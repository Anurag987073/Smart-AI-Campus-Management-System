import mongoose from 'mongoose';

// Atomic counter - used for race-free, unique complaint IDs
const counterSchema = new mongoose.Schema({ _id: String, seq: { type: Number, default: 0 } });

counterSchema.statics.next = async function (key) {
  const doc = await this.findOneAndUpdate({ _id: key }, { $inc: { seq: 1 } }, { upsert: true, new: true });
  return doc.seq;
};

export default mongoose.model('Counter', counterSchema);
