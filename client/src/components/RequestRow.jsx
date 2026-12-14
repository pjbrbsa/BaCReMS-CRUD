function RequestRow({ request, viewDetails, startEdit, handleDelete }) {
  return (
    <tr>
      <td data-label="Request ID">#{request.request_id}</td>
      <td data-label="Resident">{request.resident_name}</td>
      <td data-label="Certificate">{request.certificate_name}</td>
      <td data-label="Date">{request.request_date}</td>
      <td data-label="Status">
        <span
          className={`status-badge ${
            request.request_status === "Approved" ? "approved" : "pending"
          }`}
        >
          {request.request_status}
        </span>
      </td>
      <td data-label="Actions">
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
  );
}

export default RequestRow;
