
import SearchFilter from "./SearchFilter";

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
                <tr key={request.request_id}>
                  <td>#{request.request_id}</td>
                  <td>{request.resident_name}</td>
                  <td>{request.certificate_name}</td>
                  <td>{request.request_date}</td>

                  <td>
                    <span
                      className={`status-badge ${
                        request.request_status === "Approved"
                          ? "approved"
                          : "pending"
                      }`}
                    >
                      {request.request_status}
                    </span>
                  </td>

                  <td>
                    <div className="action-buttons">
                      <button
                        className="view-button"
                        type="button"
                        onClick={() => viewDetails(request)}
                      >
                        View
                      </button>

                      <button
                        className="edit-button"
                        type="button"
                        onClick={() => startEdit(request)}
                      >
                        Edit
                      </button>

                      <button
                        className="delete-button"
                        type="button"
                        onClick={() => handleDelete(request)}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default RequestTable;
