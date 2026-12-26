const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const { ROLE_NAMES } = require("../config/permissions");
const { BCRYPT_MIN_ROUNDS, verifyAndMigratePassword } = require("../utils/authSecurity");

const adminSchema = new mongoose.Schema(
  {
    firstName: { type: String, trim: true, default: "" },
    lastName: { type: String, trim: true, default: "" },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    employeeId: { type: String, trim: true, uppercase: true, default: "" },
    designation: { type: String, trim: true, default: "" },
    department: { type: String, trim: true, default: "" },
    address: { type: String, trim: true, default: "" },
    dateOfJoining: Date,
    teamMate: { type: String, trim: true, default: "" },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: Object.values(ROLE_NAMES),
      default: ROLE_NAMES.EMPLOYEE,
    },
    customRole: { type: mongoose.Schema.Types.ObjectId, ref: "Role", default: null },
    mustChangePassword: { type: Boolean, default: false },
    passwordResetToken: { type: String },
    passwordResetExpires: { type: Date },
    otpHash: { type: String },
    otpPurpose: { type: String },
    otpExpires: { type: Date },
    status: {
      type: String,
      // Relieved = no longer with the firm (resigned, transferred, retired…). The record is
      // kept for history; a relieved employee cannot sign in and is not on the website.
      enum: ["Active", "Inactive", "Suspended", "Pending", "Relieved"],
      default: "Active",
    },
    relievingDate: { type: Date, default: null },
    exitReason: { type: String, trim: true, default: "" },
    exitNotes: { type: String, trim: true, default: "" },
    profileImage: { type: String, default: "" },
    profileImagePublicId: { type: String, default: "" },
    lastLogin: Date,
  },
  { timestamps: true }
);

adminSchema.set("toJSON", {
  transform(_, ret) {
    delete ret.password;
    return ret;
  },
});

adminSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const existingStrongHashPattern = new RegExp(`^\\$2[aby]\\$(${BCRYPT_MIN_ROUNDS}|1[3-9]|[2-9]\\d)\\$`);
  if (existingStrongHashPattern.test(String(this.password || ""))) return next();
  this.password = await bcrypt.hash(this.password, BCRYPT_MIN_ROUNDS);
  next();
});

adminSchema.methods.comparePassword = async function (candidatePassword) {
  return verifyAndMigratePassword(this, candidatePassword);
};

module.exports = mongoose.model("Admin", adminSchema);
