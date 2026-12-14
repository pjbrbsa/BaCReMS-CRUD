function RequestForm({
  form,
  editingId,
  residents,
  certificateTypes,
  staff,
  fieldErrors,
  formError,
  handleChange,
  handleSubmit,
  clearForm,
  closeForm,
  saving,
}) {
  return (
    <div className="modal-content">
      <form onSubmit={handleSubmit} noValidate>
        {formError && (
          <div className="alert alert-error" role="alert">
            {formError}
          </div>
        )}
        <label htmlFor="resident_id">Resident</label>
        <select
          id="resident_id"
          name="resident_id"
          value={form.resident_id}
          onChange={handleChange}
          aria-invalid={Boolean(fieldErrors.resident_id)}
          aria-describedby={
            fieldErrors.resident_id ? "resident_id-error" : undefined
          }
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
        {fieldErrors.resident_id && (
          <span className="field-error" id="resident_id-error" role="alert">
            {fieldErrors.resident_id}
          </span>
        )}

        <label htmlFor="certificate_type_id">Certificate Type</label>
        <select
          id="certificate_type_id"
          name="certificate_type_id"
          value={form.certificate_type_id}
          onChange={handleChange}
          aria-invalid={Boolean(fieldErrors.certificate_type_id)}
          aria-describedby={
            fieldErrors.certificate_type_id
              ? "certificate_type_id-error"
              : undefined
          }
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
        {fieldErrors.certificate_type_id && (
          <span
            className="field-error"
            id="certificate_type_id-error"
            role="alert"
          >
            {fieldErrors.certificate_type_id}
          </span>
        )}

        <label htmlFor="staff_id">Assigned Staff</label>
        <select
          id="staff_id"
          name="staff_id"
          value={form.staff_id}
          onChange={handleChange}
          aria-invalid={Boolean(fieldErrors.staff_id)}
          aria-describedby={fieldErrors.staff_id ? "staff_id-error" : undefined}
        >
          <option value="">Select staff</option>
          {staff.map((person) => (
            <option key={person.staff_id} value={person.staff_id}>
              {person.staff_name}
            </option>
          ))}
        </select>
        {fieldErrors.staff_id && (
          <span className="field-error" id="staff_id-error" role="alert">
            {fieldErrors.staff_id}
          </span>
        )}

        <label htmlFor="request_date">Request Date</label>
        <input
          id="request_date"
          type="date"
          name="request_date"
          value={form.request_date}
          onChange={handleChange}
          max={new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Manila",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(new Date())}
          aria-invalid={Boolean(fieldErrors.request_date)}
          aria-describedby={
            fieldErrors.request_date ? "request_date-error" : undefined
          }
        />
        {fieldErrors.request_date && (
          <span className="field-error" id="request_date-error" role="alert">
            {fieldErrors.request_date}
          </span>
        )}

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
          aria-invalid={Boolean(fieldErrors.purpose_of_request)}
          aria-describedby={
            fieldErrors.purpose_of_request
              ? "purpose_of_request-error"
              : undefined
          }
        />
        {fieldErrors.purpose_of_request && (
          <span
            className="field-error"
            id="purpose_of_request-error"
            role="alert"
          >
            {fieldErrors.purpose_of_request}
          </span>
        )}

        <label htmlFor="request_status">Request Status</label>
        <select
          id="request_status"
          name="request_status"
          value={form.request_status}
          onChange={handleChange}
          aria-invalid={Boolean(fieldErrors.request_status)}
          aria-describedby={
            fieldErrors.request_status ? "request_status-error" : undefined
          }
        >
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
        </select>
        {fieldErrors.request_status && (
          <span className="field-error" id="request_status-error" role="alert">
            {fieldErrors.request_status}
          </span>
        )}

        <div className="modal-actions">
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
            className="secondary-button"
            type="button"
            onClick={clearForm}
            disabled={saving}
          >
            Clear
          </button>
          <button
            className="secondary-button"
            type="button"
            onClick={closeForm}
            disabled={saving}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default RequestForm;
