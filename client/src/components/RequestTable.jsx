
import SearchFilter from "./SearchFilter";
import RequestRow from "./RequestRow";

function RequestTable({
  requests,
  loading,
  loadRequests,
  viewDetails,
  startEdit,
  handleDelete,
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
}) {
  return (
    <div className="panel table-panel">
      <div className="panel-heading">
        <div>
          <h3>Request Records</h3>
          <p>View, search, edit, and delete certificate requests.</p>
        </div>

        <button
          className="refresh-button"
          type="button"
          onClick={loadRequests}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <SearchFilter
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
      />

      {loading ? (
        <div className="state-message" role="status">
          <span className="loader"></span>
          Loading certificate requests...
        </div>
      ) : requests.length === 0 ? (
        <div className="state-message">
          <strong>No requests found.</strong>
          <p>Try another search or add a new certificate request.</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Resident</th>
                <th>Certificate</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((request) => (
                <RequestRow
                  key={request.request_id}
                  request={request}
                  viewDetails={viewDetails}
                  startEdit={startEdit}
                  handleDelete={handleDelete}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default RequestTable;
