/**
 * Utility to format profile data using a clipboard configuration.
 *
 * Given a Profile and a ClipboardConfig, produces a formatted string
 * by evaluating each row in the config:
 * - "value" rows: look up the field on the profile and use its value
 * - "separator" rows: insert the literal separator text
 */

import type { Profile, ClipboardConfig, ClipboardConfigRow } from '../../shared/types';

/** Format a single profile using the given clipboard configuration */
export function formatProfileForClipboard(
  profile: Profile,
  config: ClipboardConfig
): string {
  return config.rows
    .map((row) => {
      if (row.fieldType === 'separator') {
        return row.fieldValue;
      }
      // "value" type — look up field on profile
      const value = getProfileField(profile, row.fieldValue);
      return value;
    })
    .join('');
}

/** Format multiple profiles, each on its own line */
export function formatProfilesForClipboard(
  profiles: Profile[],
  config: ClipboardConfig
): string {
  return profiles
    .map((p) => formatProfileForClipboard(p, config))
    .join('\n');
}

/** Look up a field value on a profile by field name */
function getProfileField(profile: Profile, fieldName: string): string {
  switch (fieldName) {
    // Identity
    case 'profileName': return profile.profileName;
    case 'profileGroup': return profile.profileGroup;
    // Shipping
    case 'shippingFirstName': return profile.shippingFirstName;
    case 'shippingLastName': return profile.shippingLastName;
    case 'shippingEmail': return profile.shippingEmail;
    case 'shippingPhone': return profile.shippingPhone;
    case 'shippingAddress1': return profile.shippingAddress1;
    case 'shippingAddress2': return profile.shippingAddress2;
    case 'shippingAddress3': return profile.shippingAddress3;
    case 'shippingCity': return profile.shippingCity;
    case 'shippingState': return profile.shippingState;
    case 'shippingZip': return profile.shippingZip;
    case 'shippingCountry': return profile.shippingCountry;
    // Billing
    case 'billingFirstName': return profile.billingFirstName;
    case 'billingLastName': return profile.billingLastName;
    case 'billingEmail': return profile.billingEmail;
    case 'billingPhone': return profile.billingPhone;
    case 'billingAddress1': return profile.billingAddress1;
    case 'billingAddress2': return profile.billingAddress2;
    case 'billingAddress3': return profile.billingAddress3;
    case 'billingCity': return profile.billingCity;
    case 'billingState': return profile.billingState;
    case 'billingZip': return profile.billingZip;
    case 'billingCountry': return profile.billingCountry;
    // Payment
    case 'cardType': return profile.cardType;
    case 'cardNumber': return profile.cardNumber;
    case 'cardExpMonth': return profile.cardExpMonth;
    case 'cardExpYear': return profile.cardExpYear;
    case 'cardCvv': return profile.cardCvv;
    case 'cardholderName': return profile.cardholderName;
    default: return '';
  }
}
