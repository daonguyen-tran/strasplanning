const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all course-related IPC handlers
 */
function registerCourseHandlers() {
  // ===== COURSE MANAGEMENT =====

  // Get all courses
  ipcMain.handle("course:getAll", async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const courses = await prisma.course.findMany({
        include: {
          event: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });
      return { success: true, data: courses };
    } catch (error) {
      console.error("Error fetching courses:", error);
      return { success: false, error: error.message };
    }
  });

  // Get courses by event ID
  ipcMain.handle("course:getByEvent", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const courses = await prisma.course.findMany({
        where: {
          eventId: eventId,
        },
        orderBy: {
          startTime: "asc",
        },
      });
      return { success: true, data: courses };
    } catch (error) {
      console.error("Error fetching courses by event:", error);
      return { success: false, error: error.message };
    }
  });

  // Get single course by ID
  ipcMain.handle("course:getById", async (event, id) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const course = await prisma.course.findUnique({
        where: { id },
        include: {
          event: true,
        },
      });
      return { success: true, data: course };
    } catch (error) {
      console.error("Error fetching course:", error);
      return { success: false, error: error.message };
    }
  });

  // Create a new course
  ipcMain.handle("course:create", async (event, courseData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const { name, color, startTime, minSpeed, maxSpeed, geoJsonData, eventId } = courseData;

      // Validate required fields
      if (!name || !startTime || !minSpeed || !maxSpeed || !geoJsonData) {
        return {
          success: false,
          error: "Missing required fields: name, startTime, minSpeed, maxSpeed, geoJsonData",
        };
      }

      // Validate speeds
      if (minSpeed <= 0 || maxSpeed <= 0) {
        return {
          success: false,
          error: "Speeds must be positive values",
        };
      }

      if (minSpeed > maxSpeed) {
        return {
          success: false,
          error: "Minimum speed cannot be greater than maximum speed",
        };
      }

      const course = await prisma.course.create({
        data: {
          name,
          color: color || "#3B82F6",
          startTime: new Date(startTime),
          minSpeed: parseFloat(minSpeed),
          maxSpeed: parseFloat(maxSpeed),
          geoJsonData: typeof geoJsonData === 'string' ? geoJsonData : JSON.stringify(geoJsonData),
          eventId: eventId || null,
        },
        include: {
          event: true,
        },
      });

      return { success: true, data: course };
    } catch (error) {
      console.error("Error creating course:", error);
      return { success: false, error: error.message };
    }
  });

  // Update a course
  ipcMain.handle("course:update", async (event, id, courseData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const { name, color, startTime, minSpeed, maxSpeed, geoJsonData, eventId } = courseData;

      // Validate speeds if provided
      if (minSpeed !== undefined && maxSpeed !== undefined) {
        if (minSpeed <= 0 || maxSpeed <= 0) {
          return {
            success: false,
            error: "Speeds must be positive values",
          };
        }

        if (minSpeed > maxSpeed) {
          return {
            success: false,
            error: "Minimum speed cannot be greater than maximum speed",
          };
        }
      }

      const updateData = {};
      if (name !== undefined) updateData.name = name;
      if (color !== undefined) updateData.color = color;
      if (startTime !== undefined) updateData.startTime = new Date(startTime);
      if (minSpeed !== undefined) updateData.minSpeed = parseFloat(minSpeed);
      if (maxSpeed !== undefined) updateData.maxSpeed = parseFloat(maxSpeed);
      if (geoJsonData !== undefined) {
        updateData.geoJsonData = typeof geoJsonData === 'string' ? geoJsonData : JSON.stringify(geoJsonData);
      }
      if (eventId !== undefined) updateData.eventId = eventId;

      const course = await prisma.course.update({
        where: { id },
        data: updateData,
        include: {
          event: true,
        },
      });

      return { success: true, data: course };
    } catch (error) {
      console.error("Error updating course:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete a course
  ipcMain.handle("course:delete", async (event, id) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      await prisma.course.delete({
        where: { id },
      });

      return { success: true };
    } catch (error) {
      console.error("Error deleting course:", error);
      return { success: false, error: error.message };
    }
  });

  // Calculate estimated time at a specific point on the course
  ipcMain.handle("course:calculateTimeAtPoint", async (event, courseId, distanceFromStart) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const course = await prisma.course.findUnique({
        where: { id: courseId },
      });

      if (!course) {
        return { success: false, error: "Course not found" };
      }

      // Convert km/h to m/s
      const minSpeedMs = (course.minSpeed * 1000) / 3600;
      const maxSpeedMs = (course.maxSpeed * 1000) / 3600;

      // Calculate time ranges
      const minTimeSeconds = distanceFromStart / maxSpeedMs; // Fastest time (max speed)
      const maxTimeSeconds = distanceFromStart / minSpeedMs; // Slowest time (min speed)

      const startTime = new Date(course.startTime);
      const earliestTime = new Date(startTime.getTime() + minTimeSeconds * 1000);
      const latestTime = new Date(startTime.getTime() + maxTimeSeconds * 1000);

      return {
        success: true,
        data: {
          earliestTime,
          latestTime,
          minTimeSeconds,
          maxTimeSeconds,
        },
      };
    } catch (error) {
      console.error("Error calculating time at point:", error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerCourseHandlers };
