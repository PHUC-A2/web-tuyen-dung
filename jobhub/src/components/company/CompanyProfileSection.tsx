'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Building, Globe, Mail, MapPin, Phone, Save, ShieldCheck, Upload } from 'lucide-react';
import { Badge, Button, Card, Input, Select, StatusBadge, Textarea, useToast } from '@/components/ui';
import { ApiRequestError, apiRequest, type ApiFieldErrors } from '@/lib/api-client';
import { DURATION, EASE_OUT } from '@/lib/motion';
import { slugify } from '@/lib/validation';
import type { CatalogOptionDto } from '@/types/profile';
import type { CompanyDto } from '@/types/company';

const LOGO_ACCEPT = 'image/jpeg,image/png,image/webp';

/** Hồ sơ doanh nghiệp của nhà tuyển dụng (T07.1 / UC07): Company Card + biểu mẫu tạo/cập nhật. */
export function CompanyProfileSection({
  initial,
  industries,
}: {
  initial: CompanyDto | null;
  industries: CatalogOptionDto[];
}) {
  const toast = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [company, setCompany] = useState<CompanyDto | null>(initial);
  const [name, setName] = useState(initial?.name ?? '');
  const [industryId, setIndustryId] = useState(initial ? String(initial.industryId) : '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(initial));
  const [taxCode, setTaxCode] = useState(initial?.taxCode ?? '');
  const [website, setWebsite] = useState(initial?.website ?? '');
  const [email, setEmail] = useState(initial?.email ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [address, setAddress] = useState(initial?.address ?? '');
  const [province, setProvince] = useState(initial?.province ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(initial?.logoUrl ?? null);
  const [fieldErrors, setFieldErrors] = useState<ApiFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const industryOptions = industries.map((industry) => ({
    value: String(industry.id),
    label: industry.name,
  }));

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function handleLogoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setLogoFile(file);
    if (logoPreview && logoPreview.startsWith('blob:')) URL.revokeObjectURL(logoPreview);
    setLogoPreview(file ? URL.createObjectURL(file) : company?.logoUrl ?? null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    setFieldErrors({});

    const form = new FormData();
    form.append('name', name);
    form.append('industryId', industryId);
    form.append('slug', slug);
    form.append('taxCode', taxCode);
    form.append('website', website);
    form.append('email', email);
    form.append('phone', phone);
    form.append('address', address);
    form.append('province', province);
    form.append('description', description);
    if (logoFile) form.append('logo', logoFile);

    try {
      const saved = await apiRequest<CompanyDto>('/api/company', { method: 'PUT', body: form });
      setCompany(saved);
      setLogoFile(null);
      setLogoPreview(saved.logoUrl);
      if (fileInputRef.current) fileInputRef.current.value = '';
      toast.success('Đã lưu hồ sơ doanh nghiệp', 'Thông tin doanh nghiệp của bạn đã được cập nhật.');
    } catch (error) {
      if (error instanceof ApiRequestError) {
        setFieldErrors(error.fields ?? {});
        toast.error('Không lưu được hồ sơ', error.message);
      } else {
        toast.error('Không lưu được hồ sơ', 'Đã xảy ra lỗi. Vui lòng thử lại.');
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <CompanyCard company={company} logoPreview={logoPreview} />

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        <Card className="flex flex-col gap-4">
          <h2 className="text-h4 font-semibold text-text-primary">Thông tin cơ bản</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Tên doanh nghiệp"
              required
              value={name}
              error={fieldErrors.name}
              onChange={(event) => handleNameChange(event.target.value)}
            />
            <Select
              label="Lĩnh vực hoạt động"
              required
              placeholder="Chọn lĩnh vực"
              value={industryId}
              error={fieldErrors.industryId}
              options={industryOptions}
              onChange={(event) => setIndustryId(event.target.value)}
            />
            <Input
              label="Định danh (slug)"
              hint="Dùng cho đường dẫn công khai, chỉ gồm chữ thường, số và dấu gạch nối."
              value={slug}
              error={fieldErrors.slug}
              onChange={(event) => {
                setSlug(event.target.value);
                setSlugTouched(true);
              }}
            />
            <Input
              label="Mã số thuế"
              value={taxCode}
              error={fieldErrors.taxCode}
              onChange={(event) => setTaxCode(event.target.value)}
            />
            <Input
              label="Website"
              placeholder="https://example.com"
              value={website}
              error={fieldErrors.website}
              onChange={(event) => setWebsite(event.target.value)}
            />
            <Input
              label="Email liên hệ"
              type="email"
              value={email}
              error={fieldErrors.email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Input
              label="Số điện thoại"
              value={phone}
              error={fieldErrors.phone}
              onChange={(event) => setPhone(event.target.value)}
            />
            <Input
              label="Tỉnh/Thành phố"
              value={province}
              error={fieldErrors.province}
              onChange={(event) => setProvince(event.target.value)}
            />
            <Input
              label="Địa chỉ"
              containerClassName="sm:col-span-2"
              value={address}
              error={fieldErrors.address}
              onChange={(event) => setAddress(event.target.value)}
            />
          </div>
          <Textarea
            label="Giới thiệu doanh nghiệp"
            rows={4}
            value={description}
            error={fieldErrors.description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="text-h4 font-semibold text-text-primary">Logo doanh nghiệp</h2>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <LogoBox src={logoPreview} name={name} />
            <div className="flex flex-col gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept={LOGO_ACCEPT}
                onChange={handleLogoChange}
                className="block w-full cursor-pointer rounded-md border border-border-strong bg-surface p-2 text-body-sm text-text-secondary file:mr-3 file:rounded-md file:border-0 file:bg-primary-50 file:px-3 file:py-1.5 file:text-body-sm file:font-semibold file:text-primary-700"
              />
              <p className="text-caption text-text-tertiary">JPG, PNG hoặc WEBP, tối đa 2MB.</p>
            </div>
          </div>
        </Card>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" isLoading={isSaving} leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}>
            {company ? 'Lưu thay đổi' : 'Tạo hồ sơ doanh nghiệp'}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Thẻ tóm tắt doanh nghiệp (Company Card) kèm badge trạng thái xác minh. */
function CompanyCard({ company, logoPreview }: { company: CompanyDto | null; logoPreview: string | null }) {
  if (!company) {
    return (
      <Card className="flex flex-col items-center gap-2 py-8 text-center">
        <Building className="h-7 w-7 text-text-muted" aria-hidden="true" />
        <h2 className="text-h4 font-semibold text-text-primary">Bạn chưa có hồ sơ doanh nghiệp</h2>
        <p className="text-body-sm text-text-secondary">
          Điền thông tin bên dưới để tạo hồ sơ doanh nghiệp và gửi yêu cầu xác minh.
        </p>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: DURATION.page, ease: EASE_OUT }}>
      <Card className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <LogoBox src={logoPreview} name={company.name} />
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-h3 font-semibold text-text-primary">{company.name}</h2>
            <StatusBadge status={company.verificationStatus} />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {company.industryName ? <Badge variant="primary">{company.industryName}</Badge> : null}
            {company.taxCode ? <Badge variant="neutral">MST: {company.taxCode}</Badge> : null}
            <span className="text-caption text-text-tertiary">/{company.slug}</span>
          </div>
          {company.description ? (
            <p className="text-body-sm text-text-secondary">{company.description}</p>
          ) : null}
          <ul className="flex flex-col gap-1.5 text-body-sm text-text-secondary">
            {company.website ? (
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-text-muted" aria-hidden="true" />
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary-700 hover:underline">
                  {company.website}
                </a>
              </li>
            ) : null}
            {company.email ? (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {company.email}
              </li>
            ) : null}
            {company.phone ? (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {company.phone}
              </li>
            ) : null}
            {company.address || company.province ? (
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-text-muted" aria-hidden="true" />
                {[company.address, company.province].filter(Boolean).join(', ')}
              </li>
            ) : null}
          </ul>
          {company.verificationStatus === 'VERIFIED' ? (
            <p className="inline-flex items-center gap-2 text-body-sm text-success">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Hồ sơ doanh nghiệp đã được xác minh.
            </p>
          ) : null}
        </div>
      </Card>
    </motion.div>
  );
}

/** Khung logo giữ đúng tỷ lệ ảnh (`object-contain`) và có biểu tượng thay thế khi chưa có. */
function LogoBox({ src, name }: { src: string | null; name: string }) {
  return (
    <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-secondary">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Logo ${name || 'doanh nghiệp'}`} className="h-full w-full object-contain p-1" />
      ) : (
        <Upload className="h-6 w-6 text-text-muted" aria-hidden="true" />
      )}
    </div>
  );
}
