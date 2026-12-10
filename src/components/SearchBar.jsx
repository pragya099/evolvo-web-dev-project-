
function SearchBar({ searchTerm, setSearchTerm }) {
  return (
    <div className="search-bar">
      <input
        type="text"
        placeholder="Search products..."
        value={searchTerm}
        onChange={(event) => setSearchTerm(event.target.value)}
      />

      {searchTerm && (
        <button onClick={() => setSearchTerm('')}>
          Clear
        </button>
      )}
    </div>
  )
}

export default SearchBar
