function SearchFilter({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
}) {
  return (
    <div className="filters">
      <label className="search-label" htmlFor="search">
        Search requests
        <input
          id="search"
          type="search"
          placeholder="Search resident or certificate..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>

      <label className="filter-label" htmlFor="status-filter">
        Status
        <select
          id="status-filter"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="">All statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
        </select>
      </label>
    </div>
  );
}

export default SearchFilter;
