import { Schema, model, Types } from 'mongoose';

export interface IProject{
    _id?: string;
    title: string;
    status: 'STARTED' | 'FINISHED' |'NOT STARTED';
    organization: Types.ObjectId;
}
    const projectSchema = new Schema<IProject>({
    title: { type: String, required: true },
    status: { type: String, enum: ['STARTED', 'FINISHED', 'NOT STARTED'], default: 'NOT STARTED' },
    organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true }
    });

    export const ProjectModel = model<IProject>('Project', projectSchema);

