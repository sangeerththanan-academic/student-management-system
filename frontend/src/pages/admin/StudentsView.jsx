import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import apiRequest from "../../services/api";
import { logout } from "../../services/authService";
import StudentFormModal from "../../components/StudentFormModal";

const API_BASE_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000";

const normalizeSearchValue = (value) =>
    String(value ?? "").toLowerCase().trim().replace(/\s+/g, " ");

const formatLastLoginValue = (value) => {
    if (!value) return "Never";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Never";

    const day = String(date.getUTCDate()).padStart(2, "0");
    const monthNames = [
        "Jan", "Feb", "Mar", "Apr", "May", "Jun",
        "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
    ];
    const month = monthNames[date.getUTCMonth()];
    const year = date.getUTCFullYear();
    const hours = String(date.getUTCHours()).padStart(2, "0");
    const minutes = String(date.getUTCMinutes()).padStart(2, "0");

    return `${day} ${month} ${year}, ${hours}:${minutes}`;
};

function StudentsView() {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);
    const [editingStudent, setEditingStudent] = useState(null);

    const loadStudents = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await apiRequest("/api/students/", { method: "GET" });
            setStudents(data.students || []);
        } catch (requestError) {
            console.error("Failed to load students:", requestError);

            if (requestError.status === 401) {
                logout();
                navigate("/login", { replace: true });
                return;
            }

            setError(
                requestError.status === 403
                    ? "You do not have permission to access students."
                    : requestError.message || "Failed to retrieve students."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const fetchStudents = async () => {
            try {
                const data = await apiRequest("/api/students/", { method: "GET" });
                if (!cancelled) setStudents(data.students || []);
            } catch (requestError) {
                if (cancelled) return;
                console.error("Failed to load students:", requestError);

                if (requestError.status === 401) {
                    logout();
                    navigate("/login", { replace: true });
                    return;
                }

                setError(
                    requestError.status === 403
                        ? "You do not have permission to access students."
                        : requestError.message || "Failed to retrieve students."
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchStudents();

        return () => {
            cancelled = true;
        };
    }, [navigate]);

    const normalizedSearchTerm = normalizeSearchValue(searchTerm);
    const filteredStudents = useMemo(() => {
        if (!normalizedSearchTerm) return students;

        return students.filter((student) => {
            const fullName = `${student.first_name ?? ""} ${student.last_name ?? ""}`;
            return [
                student.registration_no,
                student.first_name,
                student.last_name,
                fullName,
                student.email
            ].some((value) =>
                normalizeSearchValue(value).includes(normalizedSearchTerm)
            );
        });
    }, [students, normalizedSearchTerm]);

    const openAddForm = () => {
        setEditingStudent(null);
        setShowForm(true);
    };

    const openEditForm = (student) => {
        setEditingStudent(student);
        setShowForm(true);
    };

    const handleFormClose = () => {
        setShowForm(false);
        setEditingStudent(null);
    };

    const handleFormAuthError = () => {
        logout();
        navigate("/login", { replace: true });
    };

    const handleDelete = async (studentId) => {
        if (!window.confirm("Are you sure you want to delete this student?")) {
            return;
        }

        try {
            setError("");
            await apiRequest(`/api/students/${studentId}`, { method: "DELETE" });
            await loadStudents();
        } catch (requestError) {
            console.error("Delete student error:", requestError);

            if (requestError.status === 401) {
                logout();
                navigate("/login", { replace: true });
                return;
            }

            setError(requestError.message || "Failed to delete student.");
        }
    };

    const csvExport = () => {
        const headers = [
            "Student ID",
            "Registration Number",
            "First Name",
            "Last Name",
            "Email",
            "Phone Number"
        ];
        const rows = students.map((student) => [
            student.student_id ?? "",
            `"${(student.registration_no || "").replace(/"/g, '""')}"`,
            `"${(student.first_name || "").replace(/"/g, '""')}"`,
            `"${(student.last_name || "").replace(/"/g, '""')}"`,
            `"${(student.email || "").replace(/"/g, '""')}"`,
            `"${(student.phone_number || "").replace(/"/g, '""')}"`
        ]);
        const csvContent = [
            headers.join(","),
            ...rows.map((row) => row.join(","))
        ].join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = "students.csv";
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <div className="students-heading">
                <div>
                    <h2>Students</h2>
                    <p>Manage student accounts and profiles.</p>
                </div>
                <div>
                    <button className="export-csv-button" onClick={csvExport}>
                        Export CSV
                    </button>
                    <button className="add-student-button" onClick={openAddForm}>
                        + Add Student
                    </button>
                </div>
            </div>

            {error && <div className="dashboard-error">{error}</div>}

            <StudentFormModal
                show={showForm}
                editingStudent={editingStudent}
                onClose={handleFormClose}
                onSuccess={loadStudents}
                onAuthError={handleFormAuthError}
            />

            <div className="students-search">
                <input
                    type="text"
                    className="students-search-input"
                    placeholder="Search by registration number, name, or email..."
                    aria-label="Search students"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                />
                {searchTerm !== "" && (
                    <button
                        type="button"
                        className="students-search-clear"
                        onClick={() => setSearchTerm("")}
                    >
                        Clear
                    </button>
                )}
            </div>

            {!loading && students.length > 0 && (
                <p className="students-result-count">
                    {normalizedSearchTerm
                        ? `${filteredStudents.length} ${filteredStudents.length === 1 ? "student" : "students"} found`
                        : `${students.length} ${students.length === 1 ? "student" : "students"}`}
                </p>
            )}

            <div className="students-card">
                {loading ? (
                    <div className="students-loading">Loading students...</div>
                ) : students.length === 0 ? (
                    <div className="students-empty">
                        <h3>No students found</h3>
                        <p>Add your first student to get started.</p>
                    </div>
                ) : filteredStudents.length === 0 ? (
                    <div className="students-empty">
                        <h3>No matching students found</h3>
                        <p>No students match "{searchTerm.trim()}".</p>
                    </div>
                ) : (
                    <div className="students-table-wrapper">
                        <table className="students-table">
                            <thead>
                                <tr>
                                    <th>Registration No.</th>
                                    <th>Name</th>
                                    <th>Email</th>
                                    <th>Phone</th>
                                    <th>Last Login</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredStudents.map((student) => (
                                    <tr key={student.student_id}>
                                        <td><strong>{student.registration_no}</strong></td>
                                        <td>
                                            <div className="student-list-name">
                                                {student.profile_img_url ? (
                                                    <img
                                                        className="student-list-avatar"
                                                        src={new URL(student.profile_img_url, API_BASE_URL).toString()}
                                                        alt={`${student.first_name} ${student.last_name}`}
                                                    />
                                                ) : (
                                                    <span className="student-list-avatar student-list-avatar-fallback" aria-hidden="true">
                                                        {student.first_name?.charAt(0)}
                                                        {student.last_name?.charAt(0)}
                                                    </span>
                                                )}
                                                <span>{student.first_name} {student.last_name}</span>
                                            </div>
                                        </td>
                                        <td>{student.email}</td>
                                        <td>{student.phone_number}</td>
                                        <td>{formatLastLoginValue(student.last_login_at)}</td>
                                        <td>
                                            <div className="student-actions">
                                                <button className="edit-button" onClick={() => openEditForm(student)}>
                                                    Edit
                                                </button>
                                                <button className="delete-button" onClick={() => handleDelete(student.student_id)}>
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
        </>
    );
}

export default StudentsView;
