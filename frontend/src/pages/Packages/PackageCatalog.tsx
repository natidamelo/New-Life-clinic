import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Textarea } from '../../components/ui/textarea';
import { Badge } from '../../components/ui/badge';
import Dialog from '../../components/ui/dialog-wrapper';
import {
  Plus, Award, Calendar, Layers, CheckCircle2, AlertCircle, X, Edit, Power,
  Users, Tag, Search, Loader2
} from 'lucide-react';
import healthPackageService, { HealthPackage, CatalogServiceRef, PackageCategory } from '../../services/healthPackageService';
import serviceService from '../../services/serviceService';
import toast from 'react-hot-toast';

interface PackageCatalogProps {
  canManage: boolean;
}

const CATEGORIES: PackageCategory[] = [
  'General', 'Chronic Care', 'Maternity', 'Wellness', 'Executive', 'Pediatric', 'Surgical', 'Other'
];

const categoryStyles: Record<string, string> = {
  'General': 'bg-slate-500/10 text-slate-600',
  'Chronic Care': 'bg-rose-500/10 text-rose-600',
  'Maternity': 'bg-pink-500/10 text-pink-600',
  'Wellness': 'bg-emerald-500/10 text-emerald-600',
  'Executive': 'bg-indigo-500/10 text-indigo-600',
  'Pediatric': 'bg-amber-500/10 text-amber-600',
  'Surgical': 'bg-cyan-500/10 text-cyan-600',
  'Other': 'bg-slate-500/10 text-slate-600',
};

const PackageCatalog: React.FC<PackageCatalogProps> = ({ canManage }) => {
  const [packages, setPackages] = useState<HealthPackage[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);

  // Catalog service picker
  const [catalogServices, setCatalogServices] = useState<any[]>([]);
  const [isLoadingServices, setIsLoadingServices] = useState<boolean>(false);
  const [serviceSearch, setServiceSearch] = useState<string>('');

  // Category filter for the grid
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Form states
  const [name, setName] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [category, setCategory] = useState<PackageCategory>('General');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState<string>('');
  const [totalVisits, setTotalVisits] = useState<number>(5);
  const [validityDays, setValidityDays] = useState<number>(180);
  const [price, setPrice] = useState<number>(0);
  const [selectedServices, setSelectedServices] = useState<CatalogServiceRef[]>([]);
  const [familyShared, setFamilyShared] = useState<boolean>(false);
  const [maxMembers, setMaxMembers] = useState<number>(2);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchPackages = async () => {
    setIsLoading(true);
    try {
      const data = await healthPackageService.getPackages();
      setPackages(data);
    } catch (error) {
      console.error('Failed to load packages:', error);
      toast.error('Failed to load package catalog.');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchCatalogServices = async () => {
    setIsLoadingServices(true);
    try {
      const data = await serviceService.getAll({ active: true });
      setCatalogServices(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Failed to load service catalog:', error);
    } finally {
      setIsLoadingServices(false);
    }
  };

  useEffect(() => {
    fetchPackages();
    fetchCatalogServices();
  }, []);

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    if (!q) return catalogServices;
    return catalogServices.filter((s) =>
      (s.name || '').toLowerCase().includes(q) || (s.category || '').toLowerCase().includes(q)
    );
  }, [catalogServices, serviceSearch]);

  const handleToggleService = (service: any) => {
    const id = service._id || service.id;
    const exists = selectedServices.some((s) => (s.serviceId || s.name) === (id || service.name));
    if (exists) {
      setSelectedServices(selectedServices.filter((s) => (s.serviceId || s.name) !== (id || service.name)));
    } else {
      setSelectedServices([
        ...selectedServices,
        { serviceId: id, name: service.name, category: service.category, type: service.category, price: service.price || 0 }
      ]);
    }
  };

  const isServiceSelected = (service: any) => {
    const id = service._id || service.id;
    return selectedServices.some((s) => (s.serviceId || s.name) === (id || service.name));
  };

  const handleAddTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) {
      setTags([...tags, t]);
      setTagInput('');
    }
  };

  const handleTagKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddTag();
    }
  };

  const resetForm = () => {
    setName('');
    setDescription('');
    setCategory('General');
    setTags([]);
    setTagInput('');
    setTotalVisits(5);
    setValidityDays(180);
    setPrice(0);
    setSelectedServices([]);
    setServiceSearch('');
    setFamilyShared(false);
    setMaxMembers(2);
  };

  const handleOpenEdit = (pkg: HealthPackage) => {
    setEditingPackageId(pkg._id || pkg.id || null);
    setName(pkg.name);
    setDescription(pkg.description || '');
    setCategory(pkg.category || 'General');
    setTags(pkg.tags || []);
    setTotalVisits(pkg.total_visits);
    setValidityDays(pkg.validity_days);
    setPrice(pkg.price);
    // Prefer structured catalog refs; fall back to legacy name list
    const refs = (pkg.catalog_services && pkg.catalog_services.length > 0)
      ? pkg.catalog_services
      : (pkg.services || []).map((s) => ({ name: s }));
    setSelectedServices(refs);
    setFamilyShared(!!pkg.family_shared);
    setMaxMembers(pkg.max_members && pkg.max_members > 1 ? pkg.max_members : 2);
    setIsCreateOpen(true);
  };

  const handleToggleStatus = async (pkg: HealthPackage) => {
    const newStatus = !pkg.is_active;
    const pkgId = pkg._id || pkg.id;
    if (!pkgId) return;

    try {
      await healthPackageService.updatePackage(pkgId, { is_active: newStatus });
      toast.success(`Package template ${newStatus ? 'activated' : 'deactivated'} successfully!`);
      fetchPackages();
    } catch (error) {
      console.error('Failed to toggle package status:', error);
      toast.error('Failed to update package status.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Package name is required.');
      return;
    }
    if (totalVisits <= 0) {
      toast.error('Total visits must be greater than 0.');
      return;
    }
    if (validityDays <= 0) {
      toast.error('Validity period must be greater than 0 days.');
      return;
    }
    if (price < 0) {
      toast.error('Price cannot be negative.');
      return;
    }
    if (selectedServices.length === 0) {
      toast.error('Please add at least one service/test included in the package.');
      return;
    }

    const payload: Omit<HealthPackage, 'id' | '_id'> = {
      name,
      description,
      category,
      tags,
      total_visits: totalVisits,
      validity_days: validityDays,
      price,
      services: selectedServices.map((s) => s.name),
      catalog_services: selectedServices,
      family_shared: familyShared,
      max_members: familyShared ? Math.max(2, maxMembers) : 1,
      is_active: true
    };

    setIsSubmitting(true);
    try {
      if (editingPackageId) {
        await healthPackageService.updatePackage(editingPackageId, payload);
        toast.success('Package template updated successfully!');
      } else {
        await healthPackageService.createPackage(payload);
        toast.success('Package template created successfully!');
      }
      setIsCreateOpen(false);
      resetForm();
      setEditingPackageId(null);
      fetchPackages();
    } catch (error) {
      console.error(editingPackageId ? 'Failed to update package:' : 'Failed to create package:', error);
      toast.error(editingPackageId ? 'Failed to update package template.' : 'Failed to create package template.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const displayedPackages = categoryFilter === 'all'
    ? packages
    : packages.filter((p) => (p.category || 'General') === categoryFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Available Health Packages</h2>
          <p className="text-sm text-muted-foreground">
            Configure preset templates that patients can purchase and subscribe to.
          </p>
        </div>
        {canManage && (
          <Button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white shadow-md border-0"
          >
            <Plus className="w-4 h-4" /> Add Template
          </Button>
        )}
      </div>

      {/* Category filter chips */}
      {!isLoading && packages.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
              categoryFilter === 'all'
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-background border-border/70 text-muted-foreground hover:border-primary/40'
            }`}
          >
            All ({packages.length})
          </button>
          {CATEGORIES.filter((c) => packages.some((p) => (p.category || 'General') === c)).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategoryFilter(c)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
                categoryFilter === c
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-background border-border/70 text-muted-foreground hover:border-primary/40'
              }`}
            >
              {c} ({packages.filter((p) => (p.category || 'General') === c).length})
            </button>
          ))}
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="animate-pulse border-primary/5">
              <CardHeader className="h-28 bg-muted rounded-t-xl" />
              <CardContent className="space-y-3 p-6">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
                <div className="h-8 bg-muted rounded w-1/3" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : displayedPackages.length === 0 ? (
        <Card className="border-dashed border-2 border-muted flex flex-col items-center justify-center p-12 text-center">
          <Award className="w-12 h-12 text-muted-foreground/45 mb-4" />
          <h3 className="text-lg font-semibold">No package templates configured</h3>
          <p className="text-sm text-muted-foreground mt-1 max-w-sm">
            Health packages define the total visits, duration validity, and list of tests/services included in a bundle.
          </p>
          {canManage && (
            <Button onClick={() => setIsCreateOpen(true)} className="mt-4">
              Create First Template
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedPackages.map((pkg) => (
            <Card
              key={pkg._id}
              className={`flex flex-col border border-primary/10 overflow-hidden hover:shadow-lg transition-all duration-300 group rounded-2xl relative ${!pkg.is_active ? 'opacity-65' : ''}`}
            >
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />

              <CardHeader className="bg-gradient-to-b from-muted/30 to-transparent pt-6 pb-4">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant={pkg.is_active ? 'default' : 'secondary'} className={pkg.is_active ? 'bg-indigo-500/10 text-indigo-500 hover:bg-indigo-500/20' : ''}>
                      {pkg.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge className={`border-0 ${categoryStyles[pkg.category || 'General'] || categoryStyles['General']}`}>
                      {pkg.category || 'General'}
                    </Badge>
                    {pkg.family_shared && (
                      <Badge className="border-0 bg-fuchsia-500/10 text-fuchsia-600 flex items-center gap-1">
                        <Users className="w-3 h-3" /> Family
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-muted-foreground bg-background/80 px-2 py-0.5 rounded-full border border-border/40 shrink-0">
                    <span>{pkg.total_visits} Visits</span>
                  </div>
                </div>
                <CardTitle className="text-xl font-bold mt-3 text-foreground group-hover:text-primary transition-colors">
                  {pkg.name}
                </CardTitle>
                <CardDescription className="line-clamp-2 mt-1 min-h-[40px] text-xs">
                  {pkg.description || 'No description provided.'}
                </CardDescription>
                {pkg.tags && pkg.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {pkg.tags.map((t, i) => (
                      <span key={i} className="text-[10px] font-medium bg-muted px-2 py-0.5 rounded-full text-muted-foreground flex items-center gap-1">
                        <Tag className="w-2.5 h-2.5" /> {t}
                      </span>
                    ))}
                  </div>
                )}
              </CardHeader>

              <CardContent className="flex-1 space-y-4 px-6 py-2">
                <div className="flex items-baseline gap-2 border-b border-border/40 pb-3">
                  <span className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-foreground via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    {pkg.price.toLocaleString()}
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">ETB</span>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Valid for {pkg.validity_days} days ({Math.round(pkg.validity_days / 30)} Months)</span>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                    <Layers className="w-3.5 h-3.5 text-purple-500" />
                    <span>Includes {pkg.services.length} services/tests:</span>
                  </div>
                  <ul className="grid grid-cols-1 gap-1.5 pt-1 pl-1">
                    {pkg.services.map((service, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-foreground/80">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="truncate">{service}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="bg-muted/15 border-t border-border/30 px-6 py-4 flex items-center justify-between gap-4">
                <div className="text-xs text-muted-foreground font-medium">
                  <span>Template Code: {pkg._id?.substring(18).toUpperCase()}</span>
                </div>
                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(pkg)}
                      className="h-8 px-2.5 flex items-center gap-1.5 hover:bg-muted text-foreground border-border/50"
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleStatus(pkg)}
                      className={`h-8 px-2.5 flex items-center gap-1.5 border-border/50 ${
                        pkg.is_active
                          ? 'hover:bg-red-500/10 hover:text-red-600 hover:border-red-200'
                          : 'hover:bg-emerald-500/10 hover:text-emerald-600 hover:border-emerald-200'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{pkg.is_active ? 'Deactivate' : 'Activate'}</span>
                    </Button>
                  </div>
                )}
              </CardFooter>
            </Card>
          ))}
        </div>
      )}

      {/* Create / Edit Dialog */}
      <Dialog
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          resetForm();
          setEditingPackageId(null);
        }}
        title={editingPackageId ? "Edit Package Template" : "Create New Package Template"}
        description={editingPackageId ? "Update the package template details like pricing, visits, duration, and services." : "Configure a health package bundle including clinical service details, visits count, validity period, and pricing details."}
        size="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4 py-2 text-left max-h-[75vh] overflow-y-auto pr-1">
          <div className="space-y-1">
            <Label htmlFor="pkg-name">Package Name</Label>
            <Input
              id="pkg-name"
              placeholder="e.g. Diabetic Package"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="pkg-desc">Description</Label>
            <Textarea
              id="pkg-desc"
              placeholder="Provide a detailed explanation of what this package covers..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="pkg-category">Category</Label>
              <select
                id="pkg-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as PackageCategory)}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:ring-1 focus:ring-primary outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="pkg-price">Price (ETB)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground font-semibold">ETB</span>
                <Input
                  id="pkg-price"
                  type="number"
                  min={0}
                  className="pl-12"
                  value={price}
                  onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                  required
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="pkg-visits">Total Visits</Label>
              <Input
                id="pkg-visits"
                type="number"
                min={1}
                value={totalVisits}
                onChange={(e) => setTotalVisits(parseInt(e.target.value) || 0)}
                required
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="pkg-validity">Validity (Days)</Label>
              <Input
                id="pkg-validity"
                type="number"
                min={1}
                value={validityDays}
                onChange={(e) => setValidityDays(parseInt(e.target.value) || 0)}
                required
              />
            </div>
          </div>

          {/* Tags */}
          <div className="space-y-2">
            <Label>Tags</Label>
            <div className="flex gap-2">
              <Input
                placeholder="e.g. diabetes, quarterly, senior (press Enter)"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleTagKey}
              />
              <Button type="button" onClick={handleAddTag} variant="secondary">Add</Button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {tags.map((t, idx) => (
                  <Badge key={idx} variant="secondary" className="flex items-center gap-1 px-2.5 py-1 text-xs">
                    {t}
                    <button type="button" onClick={() => setTags(tags.filter((_, i) => i !== idx))} className="text-muted-foreground hover:text-foreground rounded-full p-0.5">
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          {/* Family / shared */}
          <div className="border border-border/60 rounded-xl p-4 space-y-3 bg-muted/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-fuchsia-500" />
                <div>
                  <p className="text-sm font-semibold">Family / Shared Package</p>
                  <p className="text-xs text-muted-foreground">Allow this bundle to cover multiple members with shared visits.</p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={familyShared}
                onChange={(e) => setFamilyShared(e.target.checked)}
                className="rounded border-gray-300 text-fuchsia-600 focus:ring-fuchsia-500 h-4 w-4"
              />
            </div>
            {familyShared && (
              <div className="space-y-1">
                <Label htmlFor="pkg-members" className="text-xs">Maximum Members</Label>
                <Input
                  id="pkg-members"
                  type="number"
                  min={2}
                  value={maxMembers}
                  onChange={(e) => setMaxMembers(parseInt(e.target.value) || 2)}
                  className="w-32"
                />
              </div>
            )}
          </div>

          {/* Catalog-backed services picker */}
          <div className="space-y-2">
            <Label>Included Services & Laboratory Tests</Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <Input
                placeholder="Search the services & lab-test catalog..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="border border-border/50 rounded-lg bg-muted/20 max-h-44 overflow-y-auto divide-y divide-border/40">
              {isLoadingServices ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" /> Loading catalog...
                </div>
              ) : filteredServices.length === 0 ? (
                <div className="py-6 text-center text-xs text-muted-foreground">
                  No matching services found in the catalog.
                </div>
              ) : (
                filteredServices.map((s) => {
                  const selected = isServiceSelected(s);
                  return (
                    <div
                      key={s._id || s.id || s.name}
                      onClick={() => handleToggleService(s)}
                      className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors ${
                        selected ? 'bg-indigo-500/10' : 'hover:bg-muted/40'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={selected}
                          readOnly
                          className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 h-4 w-4 pointer-events-none"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-foreground truncate">{s.name}</p>
                          <p className="text-[10px] text-muted-foreground capitalize">{s.category || s.type || 'service'}</p>
                        </div>
                      </div>
                      <span className="text-xs font-semibold text-muted-foreground shrink-0 ml-2">
                        {typeof s.price === 'number' ? `${s.price.toLocaleString()} ETB` : ''}
                      </span>
                    </div>
                  );
                })
              )}
            </div>

            {selectedServices.length === 0 ? (
              <p className="text-xs text-amber-500 flex items-center gap-1.5 mt-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Must add at least one service item to publish this package template.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5 border border-border/50 p-2 rounded-lg bg-muted/30">
                {selectedServices.map((srv, idx) => (
                  <Badge key={idx} variant="secondary" className="flex items-center gap-1 px-2.5 py-1 text-xs">
                    {srv.name}
                    <button
                      type="button"
                      onClick={() => setSelectedServices(selectedServices.filter((_, i) => i !== idx))}
                      className="text-muted-foreground hover:text-foreground rounded-full hover:bg-muted/80 p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/40">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setIsCreateOpen(false);
                resetForm();
                setEditingPackageId(null);
              }}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-700 text-white"
              disabled={isSubmitting}
            >
              {isSubmitting ? (editingPackageId ? 'Saving...' : 'Creating...') : (editingPackageId ? 'Save Changes' : 'Create Template')}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
};

export default PackageCatalog;
