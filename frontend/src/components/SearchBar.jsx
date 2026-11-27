const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search courses...',
  onClear
}) => {
  return (
    <div className="search-bar">
      <input
        type="text"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
      {value && onClear && (
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={onClear}
        >
          Clear
        </button>
      )}
    </div>
  );
};

export default SearchBar;
