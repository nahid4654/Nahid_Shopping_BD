type ProductSpecsProps = {
  material?: string;
  sizeWeight?: string;
  usage?: string;
  deliveryNote?: string;
  returnPolicy?: string;
};

export function ProductSpecs({
  material,
  sizeWeight,
  usage,
  deliveryNote = "ঢাকায় ১–২ দিন, ঢাকার বাইরে ২–৪ দিন।",
  returnPolicy = "ডেলিভারির ৩ দিনের মধ্যে রিটার্ন বা এক্সচেঞ্জ সুবিধা।",
}: ProductSpecsProps) {
  const rows = [
    material ? { label: "মেটেরিয়াল", value: material } : null,
    sizeWeight ? { label: "সাইজ ও ওজন", value: sizeWeight } : null,
    usage ? { label: "ব্যবহার", value: usage } : null,
    { label: "ডেলিভারি সময়", value: deliveryNote },
    { label: "রিটার্ন নীতি", value: returnPolicy },
  ].filter(Boolean) as Array<{ label: string; value: string }>;

  return (
    <ul className="space-y-1.5 text-sm text-[#44403C]">
      {rows.map((row) => (
        <li key={row.label} className="flex gap-2">
          <span className="font-medium text-[#1C1917] shrink-0">{row.label}:</span>
          <span>{row.value}</span>
        </li>
      ))}
    </ul>
  );
}
