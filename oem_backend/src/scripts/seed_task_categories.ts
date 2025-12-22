import 'reflect-metadata';
import { TaskCategoryModel } from '../infrastructure/persistence/mongoose/schemas/TaskCategorySchema';

/**
 * Task Category Seeder
 * Seeds default task categories for US 4.1.14
 */
export class TaskCategorySeeder {
    static async seed() {
        const defaultCategories = [
            // Safety and Security
            {
                _id: 'CTC001',
                name: 'Onboard Security Check',
                description: 'Security inspection of vessel and cargo areas',
                defaultDurationMinutes: 60
            },
            {
                _id: 'CTC002',
                name: 'Customs Inspection',
                description: 'Official customs verification and documentation check',
                defaultDurationMinutes: 120
            },
            // Maintenance
            {
                _id: 'CTC003',
                name: 'Hull Repair',
                description: 'Maintenance and repair of vessel hull',
                defaultDurationMinutes: 240
            },
            {
                _id: 'CTC004',
                name: 'Equipment Calibration',
                description: 'Calibration of navigation and safety equipment',
                defaultDurationMinutes: 90
            },
            // Cleaning and Housekeeping
            {
                _id: 'CTC005',
                name: 'Deck Cleaning',
                description: 'Cleaning and maintenance of deck areas',
                defaultDurationMinutes: 120
            },
            {
                _id: 'CTC006',
                name: 'Waste Removal',
                description: 'Collection and disposal of vessel waste',
                defaultDurationMinutes: 60
            }
        ];

        console.log('🔄 Seeding Task Categories...');

        for (const category of defaultCategories) {
            try {
                // Check if already exists
                const existing = await TaskCategoryModel.findById(category._id).exec();

                if (existing) {
                    // Update if name or description changed
                    if (existing.name !== category.name || existing.description !== category.description) {
                        await TaskCategoryModel.findByIdAndUpdate(category._id, {
                            name: category.name,
                            description: category.description,
                            defaultDurationMinutes: category.defaultDurationMinutes
                        }).exec();
                        console.log(`   📝 Updated: ${category._id} - ${category.name}`);
                    }
                } else {
                    // Create new
                    await TaskCategoryModel.create(category);
                    console.log(`   ✅ Created: ${category._id} - ${category.name}`);
                }
            } catch (error) {
                console.error(`   ❌ Error seeding ${category._id}:`, error);
            }
        }

        const count = await TaskCategoryModel.countDocuments().exec();
        console.log(`✅ Task Categories seeding complete. Total: ${count}`);
    }
}
