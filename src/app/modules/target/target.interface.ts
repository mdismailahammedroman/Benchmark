import  mongoose  from 'mongoose';



export interface ITarget  {
  _id:            mongoose.Types.ObjectId;
  name:           string;
  project:        mongoose.Types.ObjectId;
  section:        mongoose.Types.ObjectId;
  company:        mongoose.Types.ObjectId;
  order:          number;
  baseEasting?:   number | null;
  baseNorthing?:  number | null;
  baseLevel?:     number | null;
  hasBaseReading: boolean;
  isDeleted:      boolean;
  createdAt:      Date;
  updatedAt:      Date;
  firstSurveyedDate?: Date;  // Add this line
  lastSurveyedDate?: Date;   // Add this line
}