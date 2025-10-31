import React, { useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { logger } from '@/utils/logger';

interface AuthContextType {
    isAuthenticated: boolean;
    signin: (token: string) => Promise<void>;
    signout: () => Promise<void>;
}

interface AuthContextProviderProps {
    children: React.ReactNode;
}

const AuthContext = React.createContext<AuthContextType | undefined>(undefined);

const AuthContextProvider: React.FC<AuthContextProviderProps> = ({ children }) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const router = useRouter();

    useEffect(() => {
        void init();
    }, []);

    const init = async (): Promise<void> => {
        try {
            const token = await SecureStore.getItemAsync('token');
            setIsAuthenticated(Boolean(token));
            logger.debug('Auth initialization complete', { isAuthenticated: Boolean(token) });
        } catch (error) {
            logger.error('Failed to initialize auth context:', error);
            setIsAuthenticated(false);
        }
    };

    const signin = async (token: string): Promise<void> => {
        try {
            await SecureStore.setItemAsync('token', token);
            setIsAuthenticated(true);
            logger.info('User signed in successfully');
        } catch (error) {
            logger.error('Failed to sign in:', error);
            throw new Error('Failed to sign in');
        }
    };

    const signout = async (): Promise<void> => {
        try {
            logger.info('User signing out');
            await Promise.all([
                SecureStore.deleteItemAsync('isOtpVerified'),
                SecureStore.deleteItemAsync('token'),
                SecureStore.deleteItemAsync('phone_number'),
                SecureStore.deleteItemAsync('name')
            ]);
            setIsAuthenticated(false);
            router.replace('/login');
            logger.info('User signed out successfully');
        } catch (error) {
            logger.error('Failed to sign out:', error);
            throw new Error('Failed to sign out');
        }
    };

    const contextValue: AuthContextType = {
        isAuthenticated,
        signin,
        signout
    };

    return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthContextProvider');
    }
    return context;
};

export { AuthContext, useAuth, AuthContextProvider, type AuthContextType };