import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { getCourses } from "../../services/api";
import { logout } from "../../services/authService";
import CourseFormModal from "../../components/CourseFormModal";

function CoursesView() {
    const navigate = useNavigate();
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showForm, setShowForm] = useState(false);

    const loadCourses = async () => {
        try {
            setLoading(true);
            setError("");
            const data = await getCourses();
            setCourses(data.courses || []);
        } catch (requestError) {
            console.error("Failed to load courses:", requestError);

            if (requestError.status === 401) {
                logout();
                navigate("/login", { replace: true });
                return;
            }

            setError(
                requestError.status === 403
                    ? "You do not have permission to access courses."
                    : requestError.message || "Failed to retrieve courses."
            );
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        let cancelled = false;

        const fetchCourses = async () => {
            try {
                const data = await getCourses();
                if (!cancelled) setCourses(data.courses || []);
            } catch (requestError) {
                if (cancelled) return;
                console.error("Failed to load courses:", requestError);

                if (requestError.status === 401) {
                    logout();
                    navigate("/login", { replace: true });
                    return;
                }

                setError(
                    requestError.status === 403
                        ? "You do not have permission to access courses."
                        : requestError.message || "Failed to retrieve courses."
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchCourses();

        return () => {
            cancelled = true;
        };
    }, [navigate]);

    const handleAuthError = () => {
        logout();
        navigate("/login", { replace: true });
    };

    return (
        <>
            <div className="students-heading">
                <div>
                    <h2>Courses</h2>
                    <p>Manage courses and course information.</p>
                </div>
                <button className="add-student-button" onClick={() => setShowForm(true)}>
                    + Add Course
                </button>
            </div>

            {error && <div className="dashboard-error">{error}</div>}

            <CourseFormModal
                show={showForm}
                onClose={() => setShowForm(false)}
                onSuccess={loadCourses}
                onAuthError={handleAuthError}
            />

            <div className="students-card">
                {loading ? (
                    <div className="students-loading">Loading courses...</div>
                ) : courses.length === 0 ? (
                    <div className="students-empty">
                        <h3>No courses found</h3>
                        <p>Add your first course to get started.</p>
                    </div>
                ) : (
                    <div className="students-table-wrapper">
                        <table className="students-table courses-table">
                            <thead>
                                <tr>
                                    <th>Course Code</th>
                                    <th>Course Name</th>
                                    <th>Description</th>
                                    <th>Credits</th>
                                </tr>
                            </thead>
                            <tbody>
                                {courses.map((course) => (
                                    <tr key={course.course_id}>
                                        <td><strong>{course.course_code}</strong></td>
                                        <td>{course.course_name}</td>
                                        <td>{course.description || "-"}</td>
                                        <td>{course.credits}</td>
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

export default CoursesView;
