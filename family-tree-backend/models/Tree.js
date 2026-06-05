import mongoose from 'mongoose';

// Define schemas for nested objects
const AttributeSchema = new mongoose.Schema({
  birth: { type: String },
  age: { type: String },
  phone: { type: String },
  bloodGroup: { type: String },
  role: { type: String }
}, { _id: false });

// Schema for parent information to track child-parent relationships
const ParentInfoSchema = new mongoose.Schema({
  fatherId: { type: String },
  motherId: { type: String },
  fatherName: { type: String },
  motherName: { type: String }
}, { _id: false });

// Schema for a person (recursive for family tree structure)
const PersonSchema = new mongoose.Schema({
  name: { type: String, required: true },
  attributes: { type: AttributeSchema },
  image: { type: String }, // Base64 encoded image
  spouses: [{ type: mongoose.Schema.Types.Mixed }], // Array of spouses instead of single spouse
  children: [{ type: mongoose.Schema.Types.Mixed }], // Array of PersonSchema
  parentInfo: { type: ParentInfoSchema } // Track parent information for each person
}, { _id: false });

// Main Tree Schema
const TreeSchema = new mongoose.Schema({
  id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  rootCouple: { type: String },
  memberCount: { type: Number, default: 0 },
  treeData: { type: mongoose.Schema.Types.Mixed, required: true } // Root person with nested structure
}, { timestamps: true });

const Tree = mongoose.model('Tree', TreeSchema);

export default Tree;