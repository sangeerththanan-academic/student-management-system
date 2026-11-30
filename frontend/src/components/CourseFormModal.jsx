import { useState } from "react";

import { createCourse } from "../services/api";

function CourseFormModal({ show, onClose, onSuccess, onAuthError }) {
    const [formData, setFormData] = useState({
        courseCode: "",
        courseName: "",
        description: "",
        credits: ""
    });
    const [formError, setFormError] = useState("");
    const [formLoading, setFormLoading] = useState(false);

    if (!show) return null;

    const handleInputChange = (event) => {
        const { name, value } = event.target;
        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));
    };

    const resetAndClose = () => {
        setFormData({
            courseCode: "",
            courseName: "",
            description: "",
            credits: ""
        });
        setFormError("");
        onClose();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setFormError("");

        if (
            !formData.courseCode.trim() ||
            !formData.courseName.trim() ||
            formData.credits === ""
        ) {
            setFormError("Course code, course name, and credits are required.");
            return;
        }

        const credits = Number(formData.credits);
        if (!Number.isInteger(credits) || credits < 1 || credits > 30) {
            setFormError("Credits must be a whole number between 1 and 30.");
            return;
        }

        try {
            setFormLoading(true);
            await createCourse({
                courseCode: formData.courseCode.trim(),
                courseName: formData.courseName.trim(),
                description: formData.description.trim(),
                credits
            });
            onSuccess();
            resetAndClose();
        } catch (error) {
            console.error("Course save error:", error);

            if (error.status === 401) {
                onAuthError();
                return;
            }

            if (error.status === 403) {
                setFormError("You do not have permission to manage courses.");
                return;
            }

            setFormError(error.message || "Failed to create course.");
        } finally {
            setFormLoading(false);
        }
    };

    return (
        <div className="modal-overlay" onClick={resetAndClose}>
            <div className="modal-content course-form-card" onClick={(event) => event.stopPropagation()}>
                <div className="form-card-header">
                    <div>
                        <h3>Add New Course</h3>
                        <p>Create a new course record.</p>
                    </div>
                    <button type="button" className="close-form-button" onClick={resetAndClose} aria-label="Close">
                        ×
                    </button>
                </div>

                {formError && <div className="dashboard-error">{formError}</div>}

                <form className="course-form" onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label htmlFor="courseCode">Course Code</label>
                        <input
                            id="courseCode"
                            name="courseCode"
                            value={formData.courseCode}
                            onChange={handleInputChange}
                            placeholder="e.g. ICT101"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="courseName">Course Name</label>
                        <input
                            id="courseName"
                            name="courseName"
                            value={formData.courseName}
                            onChange={handleInputChange}
                            placeholder="Enter course name"
                        />
                    </div>

                    <div className="form-group course-description-group">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleInputChange}
                            placeholder="Enter course description"
                            rows="4"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="credits">Credits</label>
                        <input
                            id="credits"
                            name="credits"
                            type="number"
                            min="1"
                            max="30"
                            step="1"
                            value={formData.credits}
                            onChange={handleInputChange}
                            placeholder="e.g. 3"
                        />
                    </div>

                    <div className="form-actions">
                        <button type="button" className="cancel-button" onClick={resetAndClose}>
                            Cancel
                        </button>
                        <button type="submit" className="save-button" disabled={formLoading}>
                            {formLoading ? "Saving..." : "Save Course"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CourseFormModal;
