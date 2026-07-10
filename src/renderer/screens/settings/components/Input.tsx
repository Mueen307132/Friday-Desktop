function InputwithLabel({ label }: { label: string }) {
  return (
    <div className="grid">
      <span className="py-2 font-medium">{label}</span>
      <input type="text" placeholder="Enter" className="px-4 py-3" />
    </div>
  );
}
export default InputwithLabel;
