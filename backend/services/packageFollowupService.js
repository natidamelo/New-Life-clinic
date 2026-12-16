const cron = require('node-cron');
const PatientPackage = require('../models/PatientPackage');
const PackageVisit = require('../models/PackageVisit');
const Notification = require('../models/Notification');

/**
 * Nightly service that scans active package subscriptions for upcoming or overdue
 * follow-up (next visit) dates and raises in-app reminders for the reception desk.
 */
class PackageFollowupService {
  constructor() {
    this.isRunning = false;
  }

  async start() {
    if (this.isRunning) {
      console.log('📆 Package follow-up service already running');
      return;
    }

    console.log('📆 Starting package follow-up reminder service...');

    // Run every morning at 08:00 Africa/Addis_Ababa
    cron.schedule('0 8 * * *', async () => {
      console.log('📆 Running daily package follow-up reminder scan...');
      await this.createFollowupReminders();
    }, {
      scheduled: true,
      timezone: 'Africa/Addis_Ababa'
    });

    this.isRunning = true;
    console.log('✅ Package follow-up service started - will run daily at 08:00');
  }

  async createFollowupReminders() {
    try {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const lookAhead = new Date(startOfToday);
      lookAhead.setDate(lookAhead.getDate() + 7); // due within the next 7 days (or overdue)

      // Latest visit per active subscription that has a scheduled follow-up date
      const latestVisits = await PackageVisit.aggregate([
        { $match: { next_visit_due_date: { $ne: null } } },
        { $sort: { visit_date: -1 } },
        { $group: { _id: '$patient_package_id', doc: { $first: '$$ROOT' } } },
        { $replaceRoot: { newRoot: '$doc' } },
        {
          $lookup: {
            from: 'patientpackages',
            localField: 'patient_package_id',
            foreignField: '_id',
            as: 'pp'
          }
        },
        { $unwind: '$pp' },
        { $match: { 'pp.status': 'active', 'pp.frozen': { $ne: true } } },
        { $match: { next_visit_due_date: { $lte: lookAhead } } },
        {
          $lookup: {
            from: 'patients',
            localField: 'patient_id',
            foreignField: '_id',
            as: 'patient'
          }
        },
        { $unwind: '$patient' },
        {
          $lookup: {
            from: 'healthpackages',
            localField: 'pp.package_id',
            foreignField: '_id',
            as: 'pkg'
          }
        },
        { $unwind: '$pkg' },
        {
          $project: {
            patient_package_id: '$pp._id',
            clinicId: '$pp.clinicId',
            patientName: { $concat: ['$patient.firstName', ' ', '$patient.lastName'] },
            mrn: '$patient.patientId',
            packageName: '$pkg.name',
            next_visit_due_date: 1,
            next_visit_notes: 1
          }
        }
      ]);

      let created = 0;

      for (const v of latestVisits) {
        const due = new Date(v.next_visit_due_date);
        const dueDay = new Date(due.getFullYear(), due.getMonth(), due.getDate());
        const daysUntil = Math.round((dueDay - startOfToday) / (1000 * 60 * 60 * 24));
        const overdue = daysUntil < 0;

        // Avoid duplicate unread reminders for the same subscription + due date
        const existing = await Notification.findOne({
          type: 'appointment_reminder',
          category: 'appointment',
          read: false,
          'data.patientPackageId': v.patient_package_id.toString(),
          'data.dueDate': due.toISOString().slice(0, 10)
        });
        if (existing) continue;

        const whenText = overdue
          ? `overdue by ${Math.abs(daysUntil)} day(s)`
          : daysUntil === 0 ? 'due today' : `due in ${daysUntil} day(s)`;

        await Notification.create({
          clinicId: v.clinicId || 'default',
          type: 'appointment_reminder',
          category: 'appointment',
          title: overdue ? 'Package Follow-up Overdue' : 'Package Follow-up Due',
          message: `${v.patientName} (${v.mrn}) — ${v.packageName} follow-up ${whenText} on ${due.toLocaleDateString()}.`,
          senderId: 'system',
          senderRole: 'system',
          recipientRole: 'reception',
          priority: overdue ? 'high' : 'medium',
          read: false,
          data: {
            patientPackageId: v.patient_package_id.toString(),
            patientName: v.patientName,
            mrn: v.mrn,
            packageName: v.packageName,
            dueDate: due.toISOString().slice(0, 10),
            daysUntil,
            isOverdue: overdue
          }
        });
        created += 1;
      }

      console.log(`📆 Package follow-up scan complete. Created ${created} reminder(s).`);
    } catch (error) {
      console.error('❌ Error executing package follow-up scan:', error);
    }
  }

  async stop() {
    this.isRunning = false;
    console.log('🛑 Package follow-up service stopped');
  }
}

module.exports = new PackageFollowupService();
