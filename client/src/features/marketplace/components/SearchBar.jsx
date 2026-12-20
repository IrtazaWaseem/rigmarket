export default function SearchBar({ value, onChange, onSubmit, onClear }) {
  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit?.();
  };

  return (
    <form onSubmit={handleSubmit} className="rm-search-bar" role="search">
      <div className="input-group">
        <input
          type="search"
          className="form-control"
          placeholder="Search by title, brand, or description (e.g. Ryzen, RTX, B650)..."
          aria-label="Search hardware listings"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        {value && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={onClear}
            aria-label="Clear search"
          >
            Clear
          </button>
        )}
        <button type="submit" className="btn btn-dark px-4 fw-medium">
          Search
        </button>
      </div>
    </form>
  );
}
