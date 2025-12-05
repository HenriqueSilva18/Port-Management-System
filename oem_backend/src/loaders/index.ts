import expressLoader from './express';
import mongooseLoader from './mongoose';
// import dependencyInjectorLoader from './dependencyInjector'; // Faremos depois

export default async ({ expressApp }: { expressApp: any }) => {
    // 1. Ligar ao Mongo
    await mongooseLoader();
    console.log('✌️  DB loaded and connected!');

    // 2. Carregar configurações do Express (Cors, BodyParser, Rotas)
    await expressLoader({ app: expressApp });
    console.log('✌️  Express loaded');
};