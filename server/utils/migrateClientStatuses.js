const Client = require("../models/Client");

// Client status is now only Active / Inactive. Clients still saved as the retired
// "Prospect" or "Closed" statuses become Inactive. Safe to run on every start.
const migrateClientStatuses = async () => {
  try {
    const result = await Client.updateMany(
      { status: { $in: ["Prospect", "Closed"] } },
      { $set: { status: "Inactive" } },
      { runValidators: false }
    );
    if (result.modifiedCount) {
      console.log(`Client statuses: moved ${result.modifiedCount} Prospect/Closed client(s) to Inactive`);
    }
  } catch (error) {
    console.error("Client status migration failed:", error.message);
  }
};

module.exports = migrateClientStatuses;
