import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { logger } from '@/utils/logger';

export type TextSizeType = 'Small' | 'Medium' | 'Large';

const TEXT_SIZES = ['Small', 'Medium', 'Large'] as const;

interface TextSizeContextType {
  textSize: TextSizeType;
  setTextSize: (size: TextSizeType) => Promise<void>;
  getFontSize: () => number;
}

interface TextSizeProviderProps {
  children: React.ReactNode;
}

const TextSizeContext = createContext<TextSizeContextType | undefined>(undefined);

export const TextSizeProvider: React.FC<TextSizeProviderProps> = ({ children }) => {
  const [textSize, setTextSizeState] = useState<TextSizeType>('Medium');

  useEffect(() => {
    void loadTextSize();
  }, []);

  const loadTextSize = async (): Promise<void> => {
    try {
      const savedTextSize = await SecureStore.getItemAsync('text_size');
      if (savedTextSize && TEXT_SIZES.includes(savedTextSize as TextSizeType)) {
        setTextSizeState(savedTextSize as TextSizeType);
        logger.debug('Loaded text size:', { size: savedTextSize });
      }
    } catch (error) {
      logger.error('Error loading text size:', error);
    }
  };

  const setTextSize = async (size: TextSizeType): Promise<void> => {
    if (!TEXT_SIZES.includes(size)) {
      logger.error('Invalid text size:', { size });
      throw new Error('Invalid text size');
    }

    try {
      await SecureStore.setItemAsync('text_size', size);
      setTextSizeState(size);
      logger.debug('Text size updated:', { size });
    } catch (error) {
      logger.error('Error saving text size:', error);
      throw new Error('Failed to save text size');
    }
  };

  const getFontSize = (): number => {
    const sizes = {
      Small: 12,
      Medium: 14,
      Large: 18
    };
    return sizes[textSize];
  };

  const contextValue: TextSizeContextType = {
    textSize,
    setTextSize,
    getFontSize
  };

  return (
    <TextSizeContext.Provider value={contextValue}>
      {children}
    </TextSizeContext.Provider>
  );
};

export const useTextSize = (): TextSizeContextType => {
  const context = useContext(TextSizeContext);
  if (context === undefined) {
    throw new Error('useTextSize must be used within a TextSizeProvider');
  }
  return context;
};
