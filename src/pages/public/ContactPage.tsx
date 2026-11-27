import { ExternalLink, Mail, MapPin, MessageCircle, Phone, Clock } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useSchool } from '../../context/SchoolContext';
import { useDocumentMeta } from '../../lib/useDocumentMeta';
import { buildWhatsappUrl, safeUrlOrEmpty } from '../../lib/validators';

export function ContactPage() {
  const { settings } = useSchool();
  const schoolName = settings?.schoolName || 'RA Masyitoh Kutasari';

  useDocumentMeta({
    title: `Kontak & Lokasi – ${schoolName}`,
    description: `Alamat lengkap, jam layanan, WhatsApp, email, dan peta lokasi ${schoolName}.`,
    schoolName,
  });

  const waUrl = settings?.whatsapp
    ? buildWhatsappUrl(
        settings.whatsapp,
        `Assalamu'alaikum, saya ingin menghubungi pihak ${schoolName}.`,
      )
    : '';
  const mapsUrl = settings?.mapsUrl ? safeUrlOrEmpty(settings.mapsUrl) : '';
  const mapsEmbedUrl = settings?.mapsEmbedUrl ? safeUrlOrEmpty(settings.mapsEmbedUrl) : '';
  const instagramUrl = settings?.instagramUrl ? safeUrlOrEmpty(settings.instagramUrl) : '';
  const facebookUrl = settings?.facebookUrl ? safeUrlOrEmpty(settings.facebookUrl) : '';
  const youtubeUrl = settings?.youtubeUrl ? safeUrlOrEmpty(settings.youtubeUrl) : '';

  return (
    <PublicLayout>
      <div className="border-b border-border-hair bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-3">
          <p className="text-sm font-semibold text-emerald-primary">Hubungi Kami</p>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold text-ink tracking-tight">
            Kontak &amp; Lokasi Sekolah
          </h1>
          <p className="text-base sm:text-lg text-ink-muted leading-relaxed max-w-2xl">
            Silakan hubungi kami melalui WhatsApp, telepon, atau berkunjung langsung pada jam layanan sekolah.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5 min-w-0">
            <div className="p-5 sm:p-7 rounded-2xl border border-border-hair bg-surface space-y-6 shadow-[0_8px_24px_-10px_rgba(15,36,25,0.06)]">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-tint text-emerald-primary flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm font-semibold text-ink">Alamat Sekolah</h2>
                  <p className="text-sm text-ink-muted leading-relaxed break-words">{settings?.address}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-tint text-emerald-primary flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm font-semibold text-ink">Jam Layanan</h2>
                  <p className="text-sm text-ink-muted break-words">{settings?.serviceHours}</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-tint text-emerald-primary flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm font-semibold text-ink">Telepon &amp; WhatsApp</h2>
                  <p className="text-sm text-ink-muted break-words">
                    WhatsApp: {settings?.whatsapp || '-'}
                  </p>
                  {settings?.phone && (
                    <p className="text-sm text-ink-muted break-words">Telepon: {settings.phone}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-tint text-emerald-primary flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-sm font-semibold text-ink">Email Resmi</h2>
                  <p className="text-sm text-ink-muted break-all">{settings?.email || '-'}</p>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row flex-wrap gap-3">
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-primary hover:bg-emerald-hover rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Chat WhatsApp</span>
                  </a>
                )}
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-ink bg-surface-soft hover:bg-border-hair/60 rounded-xl transition-colors"
                  >
                    <span>Buka Google Maps</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>

            {(instagramUrl || facebookUrl || youtubeUrl) && (
              <div className="p-5 sm:p-6 rounded-2xl border border-border-hair bg-surface space-y-3">
                <h2 className="text-sm font-semibold text-ink">Media Sosial Sekolah</h2>
                <div className="flex flex-wrap gap-3">
                  {instagramUrl && (
                    <a
                      href={instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 text-sm font-medium rounded-xl border border-border-hair hover:bg-surface-soft transition-colors"
                    >
                      Instagram
                    </a>
                  )}
                  {facebookUrl && (
                    <a
                      href={facebookUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 text-sm font-medium rounded-xl border border-border-hair hover:bg-surface-soft transition-colors"
                    >
                      Facebook
                    </a>
                  )}
                  {youtubeUrl && (
                    <a
                      href={youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 text-sm font-medium rounded-xl border border-border-hair hover:bg-surface-soft transition-colors"
                    >
                      YouTube
                    </a>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-6 min-w-0">
            {mapsEmbedUrl ? (
              <div className="aspect-[4/3] rounded-3xl overflow-hidden border border-border-hair bg-surface shadow-[0_14px_32px_-12px_rgba(15,36,25,0.1)]">
                <iframe
                  title={`Peta lokasi ${schoolName}`}
                  src={mapsEmbedUrl}
                  className="w-full h-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
            ) : (
              <div className="p-6 sm:p-8 rounded-3xl border border-border-hair bg-surface-soft space-y-4">
                <h2 className="font-display text-xl font-semibold text-ink">Petunjuk Lokasi</h2>
                <p className="text-sm sm:text-base text-ink-muted leading-relaxed break-words">
                  {settings?.address}
                </p>
                <p className="text-xs text-ink-subtle leading-relaxed">
                  Pengelola sekolah dapat menempelkan tautan sematan (embed URL) Google Maps melalui menu Admin &rarr; Pengaturan Sekolah agar peta tampil langsung di halaman ini.
                </p>
                {mapsUrl && (
                  <a
                    href={mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-5 py-3 text-sm font-semibold text-emerald-primary bg-surface border border-border-hair rounded-xl hover:bg-emerald-tint transition-colors"
                  >
                    <span>Lihat di Google Maps</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
