function RequestForm({
  form,
  editingId,
  residents,
  certificateTypes,
  staff,
  handleChange,
  handleSubmit,
  resetForm,
  saving,
}) {
  return (
    <div className="panel form-panel" id="request-form">
      <div className="panel-heading">
        <div>
          <h3>{editingId ? "Edit Request" : "Add New Request"}</h3>
          <p>
            {editingId
              ? `Updating request #${editingId}`
              : "Enter the details of the certificate request."}
          </p>
        </div>

        {editingId && (
          <button
            className="text-button"
            type="button"
            onClick={resetForm}
          >
            Cancel edit
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        <label htmlFor="resident_id">Resident</label>
        <select
          id="resident_id"
          name="resident_id"
          value={form.resident_id}
          onChange={handleChange}
          required
        >
          <option value="">Select resident</option>
          {residents.map((resident) => (
            <option
              key={resident.resident_id}
              value={resident.resident_id}
            >
              {resident.resident_name}
            </option>
          ))}
        </select>

        <label htmlFor="certificate_type_id">Certificate Type</label>
        <select
          id="certificate_type_id"
          name="certificate_type_id"
          value={form.certificate_type_id}
          onChange={handleChange}
          required
        >
          <option value="">Select certificate type</option>
          {certificateTypes.map((certificate) => (
            <option
              key={certificate.certificate_type_id}
              value={certificate.certificate_type_id}
            >
              {certificate.certificate_name}
            </option>
          ))}
        </select>

        <label htmlFor="staff_id">Assigned Staff</label>
        <select
          id="staff_id"
          name="staff_id"
          value={form.staff_id}
          onChange={handleChange}
          required
        >
          <option value="">Select staff</option>
          {staff.map((person) => (
            <option key={person.staff_id} value={person.staff_id}>
              {person.staff_name}
            </option>
          ))}
        </select>

        <label htmlFor="request_date">Request Date</label>
        <input
          id="request_date"
          type="date"
          name="request_date"
          value={form.request_date}
          onChange={handleChange}
          max={new Date().toLocaleDateString("en-CA")}
          required
        />

        <label htmlFor="purpose_of_request">Purpose of Request</label>
        <textarea
          id="purpose_of_request"
          name="purpose_of_request"
          value={form.purpose_of_request}
          onChange={handleChange}
          placeholder="Enter the purpose of the request"
          minLength="3"
          maxLength="150"
          rows="3"
          required
        />

        <label htmlFor="request_status">Request Status</label>
        <select
          id="request_status"
          name="request_status"
          value={form.request_status}
          onChange={handleChange}
          required
        >
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
        </select>

        <div className="form-actions">
          <button
            className="primary-button"
            type="submit"
            disabled={saving}
          >
            {saving
              ? "Saving..."
              : editingId
                ? "Save Changes"
                : "Add Request"}
          </button>

          <button
            className="cancel-button"
            type="button"
            onClick={resetForm}
          >
            Clear
          </button>
        </div>
      </form>
    </div>
  );
}

export default RequestForm;
