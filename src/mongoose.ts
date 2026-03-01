import mongoose from 'mongoose';
import { IUser, UserModel } from './user.js';
import { OrganizationModel, IOrganization } from './organization.js';
import { IProject, ProjectModel } from './Service Layer/project.js';

async function runDemo() {
    try {
        // --- 1. CONNECTION  ---
        await mongoose.connect('mongodb://127.0.0.1:27017/ea_mongoose');
        console.log('🚀 Connected to MongoDB');

        // --- 2. CLEANING (Idempotency) ---
        console.log('🧹 Cleaning database...');
        await UserModel.deleteMany({});
        await OrganizationModel.deleteMany({});
        await ProjectModel.deleteMany({});

        // --- 3. SEEDING (The missing part) ---
        console.log('🌱 Seeding data...');

        // 3.1 Create Organizations first
        const orgs = await OrganizationModel.insertMany([
            { name: 'Initech', country: 'USA' },
            { name: 'Umbrella Corp', country: 'UK' }
        ]);
        
        const initechId = orgs[0]._id;
        const umbrellaId = orgs[1]._id;

        // 3.2 Create Users linked to Orgs
        // Manual referencial integrity: We use the actual _id from the created organizations to ensure valid references.
        const usersData = [
          { name: 'Bill', email: 'bill@initech.com', role: 'ADMIN', organization: initechId },
          { name: 'Peter', email: 'peter@initech.com', role: 'USER', organization: initechId },
          { name: 'Alice', email: 'alice@umbrella.com', role: 'EDITOR', organization: umbrellaId }
        ];

        const users = await UserModel.insertMany(usersData);
        console.log('All data seeded correctly');



         // --- 4.1 DEMO: CRUD OPERATIONS ---
        console.log('\n🔧 CRUD DEMO:');
        // We find the first user by _id
        const user: IUser | null = await UserModel.findById(users[0]._id);
        console.log(`User: ${user?.name}`);

        // We find a user by name
        const bill = await UserModel.findOne({ name: 'Bill' });
        console.log(bill);

        // Partial<IUser> indicates that the resulting object may have only some of the IUser fields, which is useful when we select only a subset of fields.
        // select() allows us to specify which fields we want to retrieve. 
        // lean() returns a plain JS object instead of a Mongoose Document, which is more lightweight if we don't need the extra methods.
        
        const userPartial: Partial<IUser> | null  = await UserModel.findOne({ name: 'Bill' })
          .select('name email')
          .lean();
        console.log(userPartial);

        // --- 4.2 DEMO: POPULATE (Simulating JOINs) ---
        console.log('\n🔍 POPULATE:');
        
        // We find 'Bill' and ask Mongoose to fetch his Organization details
        const billOrg = await UserModel.findOne({ name: 'Bill' })
          .populate('organization') // The Magic: Replaces ObjectId with the Object
          .lean();

        // TypeScript Trick: We assert the type to tell TS that organization is now populated
        // (In a real app, we would use a specific Interface for populated results)
        const orgDetails = billOrg?.organization as unknown as IOrganization;
        
        console.log(billOrg);
        console.log(`Works at: ${orgDetails?.name} (${orgDetails?.country})`);

        //Una nova col·lecció enllaçada
        //CRUD de la nova col·lecció:
        //create: Guarda.
        const projectsData = [
            { title: 'Project 1', status: 'STARTED', organization: initechId },
            { title: 'Project 2', status: 'NOT STARTED', organization: umbrellaId },
            { title: 'Project 3', status: 'FINISHED', organization: initechId }
        ];
        const projects = await ProjectModel.insertMany(projectsData);

        //getById(id): Retorna amb el seu populate de la col·lecció enllaçada.
        const project: IProject | null = await ProjectModel.findById(projects[0]._id).populate('organization').lean();
        console.log(`Project: ${project?.title}, Status: ${project?.status}`);

        //update(id, data): Modifica les dades.
        const updatedProject = await ProjectModel.findByIdAndUpdate(projects[0]._id, { status: 'FINISHED' }, { new: true }).lean();
        console.log(`Updated Project: ${updatedProject?.title}, New Status: ${updatedProject?.status}`);

        const allProjectsBefore = await ProjectModel.find().lean();
        console.log('All Projects Before Deletion:', allProjectsBefore);

        //delete(id): Elimina.
        await ProjectModel.findByIdAndDelete(projects[1]._id);
        console.log(`Project with ID ${projects[1]._id} deleted.`);

        //listAll(): Llista tots els documents usant .lean().   
        const allProjectsLater = await ProjectModel.find().lean();
        console.log('All Projects:', allProjectsLater);

        
        // --- 5. DEMO: AGGREGATION PIPELINE ---
        console.log('\n📊 TESTING AGGREGATION:');

        const report = await ProjectModel.aggregate([
            {
                $lookup: {
                    from: 'organizations', 
                    localField: 'organization',
                    foreignField: '_id',
                    as: 'orgDetails'
                }
            },
            { $unwind: '$orgDetails' },

            {
                $lookup: {
                    from: 'users',
                    localField: 'organization',
                    foreignField: 'organization',
                    as: 'teamMembers'
                }
            },

            {
                $project: {
                    _id: 0,
                    Proyecto: '$title',
                    Estado: '$status',
                    Organizacion: '$orgDetails.name',
                    ID_Organizacion: '$orgDetails._id',
                    Pais: '$orgDetails.country',
                    Total_Usuarios_Org: { $size: '$teamMembers' },
                    Usuarios: '$teamMembers.name'
                }
            }
        ]);

        
        console.table(report);

    } catch (err) {
        console.error('❌ Error:', err);
    } finally {
        await mongoose.disconnect();
        console.log('👋 Disconnected');
    }
}

runDemo();