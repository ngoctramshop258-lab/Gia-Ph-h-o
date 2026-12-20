import { Download, RotateCcw, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import type { GenealogyData, UserRole } from '../types/genealogy';
import { downloadJsonBackup } from '../utils/text';

interface ChronicleViewProps {
  data: GenealogyData;
  role: UserRole;
  onUpdatePatriarchNote: (note: string) => void;
  onImportJson: (raw: string) => void;
  onResetSeed: () => void;
}

export function ChronicleView({
  data,
  role,
  onUpdatePatriarchNote,
  onImportJson,
  onResetSeed,
}: ChronicleViewProps) {
  const [editingNote, setEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState(data.meta.patriarchNote);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onImportJson(reader.result);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="max-w-[1160px] mx-auto px-5 md:px-8 py-10 space-y-14">
      {/* Editorial Header */}
      <header className="border-b border-[#E0D8C9] pb-8 space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-[#78350F]">
          {data.meta.originPlace} · {data.meta.foundedYear}
        </p>
        <h1 className="font-serif text-4xl sm:text-5xl font-semibold text-[#1C1917] leading-tight">
          Phả ký & Tộc ước họ Đào
        </h1>
        <p className="text-base text-[#57534E] max-w-2xl">
          Tư liệu chép về nguồn gốc khai lập dòng họ, truyền thống hiếu học và những quy ước gìn giữ nếp nhà cho các đời sau.
        </p>
      </header>

      {/* Editorial Chronicle Chapters */}
      <div className="space-y-16">
        {data.meta.chronicle.map((section, idx) => (
          <article key={section.id} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            <div className="lg:col-span-7 space-y-5">
              <div className="space-y-1.5">
                <p className="text-xs font-mono uppercase tracking-widest text-[#78350F]">
                  {section.chapterLabel}
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#1C1917]">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-sm text-[#57534E] italic font-serif">{section.subtitle}</p>
                )}
              </div>

              <div className="space-y-4 text-[1rem] leading-[1.8] text-[#292524] max-w-[65ch]">
                {section.content.split('\n\n').map((para, pIdx) => (
                  <p key={pIdx} className={idx === 0 && pIdx === 0 ? 'drop-cap' : ''}>
                    {para}
                  </p>
                ))}
              </div>

              {section.pullQuote && (
                <blockquote className="my-6 py-5 border-y border-[#E0D8C9]">
                  <p className="font-serif text-xl sm:text-2xl italic text-[#8C2318] leading-snug">
                    “{section.pullQuote}”
                  </p>
                </blockquote>
              )}
            </div>

            {section.imageUrl && (
              <figure className="lg:col-span-5 lg:mt-8">
                <div className="overflow-hidden rounded-lg border border-[#E0D8C9] bg-[#F2EDE4]">
                  <img
                    src={section.imageUrl}
                    alt={section.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto object-cover"
                  />
                </div>
                {section.imageCaption && (
                  <figcaption className="mt-2.5 text-xs font-serif italic text-[#57534E]">
                    {section.imageCaption}
                  </figcaption>
                )}
              </figure>
            )}
          </article>
        ))}
      </div>

      {/* Tộc Ước / Clan Rules */}
      <section className="border-t border-[#E0D8C9] pt-10 space-y-6">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#78350F]">Gia quy dòng tộc</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold text-[#1C1917]">Tộc ước họ Đào</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {data.meta.tocUoc.map((rule, i) => (
            <div key={rule.id} className="border-t border-[#E0D8C9] pt-4 space-y-2">
              <p className="font-mono text-xs text-[#8C2318] tabular-nums">Điều {i + 1}</p>
              <h3 className="font-serif text-xl font-semibold text-[#1C1917]">{rule.title}</h3>
              <p className="text-sm leading-relaxed text-[#57534E]">{rule.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Patriarch Note + Data Management */}
      <section className="border-t border-[#E0D8C9] pt-10 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-[#1C1917]">Lời dặn của Trưởng tộc</h2>
            {role === 'admin' && !editingNote && (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(data.meta.patriarchNote);
                  setEditingNote(true);
                }}
                className="text-xs font-medium text-[#8C2318] hover:underline cursor-pointer"
              >
                Chỉnh sửa
              </button>
            )}
          </div>
          {editingNote ? (
            <div className="space-y-3">
              <textarea
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="w-full p-3 rounded-md border border-[#D4C9B8] bg-[#FFFFFF] text-sm text-[#1C1917] focus:outline-none focus:border-[#8C2318]"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onUpdatePatriarchNote(noteDraft.trim() || data.meta.patriarchNote);
                    setEditingNote(false);
                  }}
                  className="px-4 py-2 rounded-md bg-[#8C2318] text-[#FBF9F5] text-xs font-medium hover:bg-[#6F1A11] cursor-pointer"
                >
                  Lưu thay đổi
                </button>
                <button
                  type="button"
                  onClick={() => setEditingNote(false)}
                  className="px-4 py-2 rounded-md border border-[#D4C9B8] text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            </div>
          ) : (
            <p className="font-serif text-lg leading-relaxed text-[#292524] italic">
              “{data.meta.patriarchNote}”
            </p>
          )}
        </div>

        <div className="md:col-span-5 bg-[#FFFFFF] border border-[#E0D8C9] rounded-lg p-5 space-y-4">
          <h3 className="font-serif text-lg font-semibold text-[#1C1917]">Quản lý bản lưu trữ</h3>
          <p className="text-xs leading-relaxed text-[#57534E]">
            Bản demo hiện lưu trực tiếp trên máy của bạn để dễ dùng thử ngay. Bạn có thể sao lưu ra file JSON gửi người thân hoặc khôi phục lại dữ liệu mẫu bất cứ lúc nào.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => downloadJsonBackup(data)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Sao lưu JSON
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] text-xs font-medium text-[#1C1917] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Nhập file JSON
            </button>
            {role === 'admin' && (
              <button
                type="button"
                onClick={onResetSeed}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4C9B8] text-xs font-medium text-[#78350F] hover:border-[#8C2318] hover:text-[#8C2318] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Khôi phục mẫu
              </button>
            )}
            <input ref={fileRef} type="file" accept=".json" onChange={handleFile} className="hidden" />
          </div>
        </div>
      </section>
    </div>
  );
}
