// src/components/store/ProductAttributes.tsx
export default function ProductAttributes({
  type,
  attributes,
}: {
  type: string;
  attributes: Record<string, unknown>;
}) {
  const diamondFields = [
    { key: "carat", label: "Carat Weight" },
    { key: "cut", label: "Cut" },
    { key: "color", label: "Color" },
    { key: "clarity", label: "Clarity" },
    { key: "shape", label: "Shape" },
    { key: "fluorescence", label: "Fluorescence" },
    { key: "certificate", label: "Certificate" },
    { key: "certificateNumber", label: "Cert. Number" },
    { key: "mmLength", label: "Length (mm)" },
    { key: "mmWidth", label: "Width (mm)" },
    { key: "mmDepth", label: "Depth (mm)" },
    { key: "depthPercent", label: "Depth %" },
    { key: "tablePercent", label: "Table %" },
    { key: "polish", label: "Polish" },
    { key: "symmetry", label: "Symmetry" },
  ];

  const gemstoneFields = [
    { key: "carat", label: "Carat Weight" },
    { key: "species", label: "Species" },
    { key: "variety", label: "Variety" },
    { key: "color", label: "Color" },
    { key: "origin", label: "Origin" },
    { key: "treatment", label: "Treatment" },
    { key: "shape", label: "Shape" },
    { key: "certificate", label: "Certificate" },
    { key: "certificateNumber", label: "Cert. Number" },
    { key: "mmLength", label: "Length (mm)" },
    { key: "mmWidth", label: "Width (mm)" },
    { key: "mmDepth", label: "Depth (mm)" },
  ];

  const fields = type === "DIAMOND" ? diamondFields : gemstoneFields;
  const rows = fields.filter((f) => attributes[f.key] !== undefined && attributes[f.key] !== null && attributes[f.key] !== "");

  if (rows.length === 0) return null;

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="bg-gray-50 px-4 py-2 border-b">
        <h3 className="font-medium text-sm">Stone Details</h3>
      </div>
      <table className="w-full text-sm">
        <tbody className="divide-y">
          {rows.map((f) => (
            <tr key={f.key}>
              <td className="px-4 py-2 text-gray-500 w-1/2">{f.label}</td>
              <td className="px-4 py-2 font-medium">{String(attributes[f.key])}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
