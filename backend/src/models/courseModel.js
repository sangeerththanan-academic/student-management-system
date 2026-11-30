const pool = require("../config/db");

const createCourse = async (courseCode, courseName, description, credits) => {
    const [result] = await pool.execute(
        `INSERT INTO courses
         (course_code, course_name, description, credits)
         VALUES (?, ?, ?, ?)`,
        [courseCode, courseName, description, credits]
    );

    return result.insertId;
};

const getAllCourses = async () => {
    const [rows] = await pool.execute(
        `SELECT
            course_id,
            course_code,
            course_name,
            description,
            credits,
            created_at,
            updated_at
         FROM courses
         ORDER BY course_id DESC`
    );

    return rows;
};

module.exports = {
    createCourse,
    getAllCourses
};
