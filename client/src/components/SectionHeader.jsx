const SectionHeader = ({ eyebrow, title, action }) => (
  <div className="mb-8 flex flex-col gap-4 border-b border-line/80 pb-5 sm:flex-row sm:items-end sm:justify-between">
    <div className="max-w-3xl">
      {eyebrow && <p className="text-sm font-black uppercase tracking-[0.18em] text-pine">{eyebrow}</p>}
      <h2 className="mt-2 text-2xl font-black tracking-normal text-ink sm:text-3xl">{title}</h2>
    </div>
    {action}
  </div>
);

export default SectionHeader;
