import { createClient } from 'redis'; 
import { envVars } from '.';

export const bullmqConnectionOptions = {
    username: envVars.REDIS_USERNAME,
    password: envVars.REDIS_PASS,
    host: envVars.REDIS_HOST,
    port: Number(envVars.REDIS_PORT),
};

export const redisClient = createClient({
    username: envVars.REDIS_USERNAME,
    password: envVars.REDIS_PASS,
    socket: { 
        host: envVars.REDIS_HOST,
        port: Number(envVars.REDIS_PORT)
    }
});

redisClient.on('error', err => console.log('Redis Client Error', err));

export const redisConnection = async()=>{
    if(!redisClient.isOpen){
        await redisClient.connect();
    }
}

export const redisDisconnect = async (): Promise<void> => {
    if (!redisClient.isOpen) return;

    try {
        await redisClient.quit();
        console.log('Redis disconnected');
    } catch (error) {
        console.error('Redis graceful quit failed, forcing disconnect:', error);
    }
};