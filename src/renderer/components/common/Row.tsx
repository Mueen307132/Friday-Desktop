interface IRow {
  className?: string;
  children: React.ReactNode;
}

const Row: React.FC<IRow> = ({ className, children }) => {
  return <div className={`flex items-center ${className}`}>{children}</div>;
};

export default Row;
