/**
 * @file timestampfomat.tsx
 * Utility for formatting chat timestamps with localization support
 * Handles UTC to local timezone conversion and i18n formatting
 */

import { logger } from '@/utils/logger';

type Language = 'English' | 'Hindi';

/**
 * Formats a timestamp for chat messages based on the device's local time zone
 * * @param input - ISO string or Date object representing the timestamp (assumed to be in UTC)
 * @param t - The translation function from the LanguageContext.
 * @param language - The current language from the LanguageContext.
 * @returns Formatted string like "Today at 2:30 PM", "Yesterday at 5:45 PM", or "15 May at 10:30 AM"
 */
export const formatChatTimestamp = (
  input: string | Date | undefined | null,
  t: (key: string) => string,
  language: Language
): string => {
  // Handle undefined or null input
  if (!input) {
    logger.warn('No timestamp provided to formatChatTimestamp');
    return t('invalid_date');
  }

  // Ensure we have a valid Date object
  let date: Date;
  
  if (input instanceof Date) {
    date = input;
  } else if (typeof input === 'string') {
    // For string inputs, ensure proper parsing
    // If the string doesn't have timezone info, it's assumed to be UTC
    if (input.endsWith('Z') || input.includes('+')) {
      // ISO string already has timezone info
      date = new Date(input);
    } else {
      // Add UTC indicator if missing
      date = new Date(input + 'Z');
    }
  } else {
    logger.error('Invalid input type provided to formatChatTimestamp:', typeof input);
    return t('invalid_date');
  }
  
  // Check if the date is valid
  if (isNaN(date.getTime())) {
    logger.error('Invalid date provided to formatChatTimestamp:', input);
    return t('invalid_date');
  }
  
  const locale = language === 'Hindi' ? 'hi-IN' : 'en-US';
  
  // Format time in the device's local time zone
  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  
  const formattedTime = timeFormatter.format(date);
  
  // We need to check "today" and "yesterday" based on the device's local time
  const localToday = new Date();
  localToday.setHours(0, 0, 0, 0);
  
  const localYesterday = new Date(localToday);
  localYesterday.setDate(localYesterday.getDate() - 1);
  
  const dateStartOfDay = new Date(date);
  dateStartOfDay.setHours(0, 0, 0, 0);
  
  // Check if the date matches today or yesterday in local time
  if (dateStartOfDay.getTime() === localToday.getTime()) {
    return `${t('today')} ${t('at')} ${formattedTime}`;
  }
  
  if (dateStartOfDay.getTime() === localYesterday.getTime()) {
    return `${t('yesterday')} ${t('at')} ${formattedTime}`;
  }
  
  // Format date for other cases
  const month = t(`monthNames.${date.getMonth()}`);
  const day = date.getDate();
  
  return `${day} ${month} ${t('at')} ${formattedTime}`;
};

// Examples showing different use cases (commented out to avoid production logging):
/*
const utcString = '2023-12-25T12:00:00Z';
logger.debug(formatChatTimestamp(utcString, t => t, 'English')); // Will show in local timezone

const now = new Date();
logger.debug(formatChatTimestamp(now, t => t, 'English')); // Today at 5:30 PM
logger.debug(formatChatTimestamp(new Date(now.getTime() - 86400000), t => t, 'English')); // Yesterday at 5:30 PM
*/