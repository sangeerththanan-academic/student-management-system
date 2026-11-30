const pool = require("../config/db");
const {
    createCourse,
    getAllCourses
} = require("../models/courseModel");

const addCourse = async (req, res) => {
    const {
        courseCode,
        courseName,
        description = "",
        credits
    } = req.body;

    if (!courseCode?.trim() || !courseName?.trim() || credits === undefined) {
        return res.status(400).json({
            success: false,
            message: "Course code, course name, and credits are required"
        });
    }

    const parsedCredits = Number(credits);

    if (
        !Number.isInteger(parsedCredits) ||
        parsedCredits < 1 ||
        parsedCredits > 30
    ) {
        return res.status(400).json({
            success: false,
            message: "Credits must be a whole number between 1 and 30"
        });
    }

    try {
        const [existing] = await pool.execute(
            `SELECT course_id
             FROM courses
             WHERE course_code = ?
             LIMIT 1`,
            [courseCode.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                success: false,
                message: "Course code is already registered"
            });
        }

        const courseId = await createCourse(
            courseCode.trim(),
            courseName.trim(),
            description.trim(),
            parsedCredits
        );

        return res.status(201).json({
            success: true,
            message: "Course created successfully",
            course: {
                courseId,
                courseCode: courseCode.trim(),
                courseName: courseName.trim(),
                description: description.trim(),
                credits: parsedCredits
            }
        });
    } catch (error) {
        console.error("Create course error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to create course"
        });
    }
};

const getCourses = async (req, res) => {
    try {
        const courses = await getAllCourses();

        return res.status(200).json({
            success: true,
            count: courses.length,
            courses
        });
    } catch (error) {
        console.error("Get courses error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve courses"
        });
    }
};

module.exports = {
    addCourse,
    getCourses
};
