const User = require("../Models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const {getWeekDay} = require("../utils/getDayName.js")

/**
 * 1. CREATE USER API
 * - Hash password
 * - Save user
 * - Generate JWT token
 */
exports.createUser = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
      address,
      latitude,
      longitude,

    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.json({
        status_code: 400,
        message: "Email already exists"
      });
    }

    // Encrypt password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create user
    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      address,
      latitude,
      longitude,
    });

    // Generate JWT
    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "30d" }
    );

    res.json({
      status_code: 200,
      message: "User created successfully",
      data: {
        token
      }
    });
  } catch (error) {
    res.json({
      status_code: 500,
      message: error.message
    });
  }
};

/**
 * 2. CHANGE ALL USERS STATUS
 */
exports.changeStatus = async (req, res) => {

  try {
    await User.updateMany(
      {},
      [
        {
          $set: {
            status: {
              $cond: [
                { $eq: ["$status", "ACTIVE"] },
                "INACTIVE",
                "ACTIVE",
              ],
            },
          },
        },
      ],
      { updatePipeline: true }
    );

    return res.status(200).json({
      status_code: "200",
      message: "User statuses toggled successfully",
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      status_code: "500",
      message: error.message,
    });
  }


};

/**
 * 3. GET DISTANCE API
 * - User fetched from JWT token
 * - Calculate distance using latitude & longitude
 */
exports.getDistance = async (req, res) => {

  console.log('hit')
  try {
    let { startLat, startLon, endLat, endLon } = req.body;

    console.log('hit2')
    if (
      startLat === undefined ||
      startLon === undefined ||
      endLat === undefined ||
      endLon === undefined
    ) {
      return res.status(400).json({
        error: "Missing latitude or longitude",
      });
    }

    console.log('hit3')

    startLat = Number(startLat);
    startLon = Number(startLon);
    endLat = Number(endLat);
    endLon = Number(endLon);

    if ([startLat, startLon, endLat, endLon].some(isNaN)) {
      return res.status(400).json({
        error: "Latitude and longitude must be numbers",
      });
    }
    // this is a free api to calculate distance between two location
    const url = `https://router.project-osrm.org/route/v1/driving/${startLon},${startLat};${endLon},${endLat}?overview=false`;


    const response = await fetch(url);
    const data = await response.json();

    if (!data.routes || !data.routes.length) {
      return res.status(400).json({
        error: "No route found",
        osrm_response: data,
      });
    }

    return res.status(200).json({
      distance_km: `${(data.routes[0].distance / 1000).toFixed(2)}Km`,
    });


  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Failed to calculate distance",
    });
  }
};




/**
 * 4. GET USER LIST BY WEEK NUMBER
 */

exports.getUsersByWeek = async (req, res) => {
  try {
    let { week_number } = req.body; // array of day numbers

    if (!Array.isArray(week_number) || week_number.length === 0) {
      return res.status(400).json({
        status_code: 400,
        message: "week_number must be a non-empty array of numbers"
      });
    }

    // Ensure numbers are valid 0-6
    week_number = week_number.filter(num => typeof num === "number" && num >= 0 && num <= 6);

    if (week_number.length === 0) {
      return res.status(400).json({
        status_code: 400,
        message: "week_number must contain valid numbers from 0 to 6"
      });
    }

    // Fetch users whose week_number contains any requested day
    const users = await User.find({
      week_number: { $in: week_number }
    });

    // Group users by day name in proper order (0 → 6)
    const result = {};
    for (let dayNum = 0; dayNum <= 6; dayNum++) {
      if (week_number.includes(dayNum)) {
        const dayName = getWeekDay(dayNum);
        const dayUsers = users.filter(
          user => Array.isArray(user.week_number) && user.week_number.includes(dayNum)
        );
        if (dayUsers.length > 0) {
          result[dayName] = dayUsers;
        }
      }
    }

    res.json({
      status_code: 200,
      message: "User list fetched successfully",
      data: result
    });

  } catch (error) {
    res.status(500).json({
      status_code: 500,
      message: error.message
    });
  }
};
