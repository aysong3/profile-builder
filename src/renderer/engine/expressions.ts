/**
 * Expression Engine — parses and evaluates expression strings.
 *
 * Supported expression syntax (wrapped in double braces):
 *
 *   {{jig}}           — Random "jigging" of the current field value
 *                        (e.g., adds dots to email, abbreviates address)
 *   {{random}}         — Random value appropriate for the field type
 *   {{catchall:domain.com}} — Generate catch-all email: random@domain.com
 *   {{literal:text}}   — Use the literal text as-is
 *   {{firstname}}      — Random first name
 *   {{lastname}}       — Random last name
 *   {{fullname}}       — Random full name (first + last)
 *   {{email:domain}}   — Random email at the given domain
 *   {{phone}}          — Random US phone number
 *   {{city}}           — Random US city
 *   {{state}}          — Random US state abbreviation
 *   {{zip}}            — Random 5-digit US zip code
 *   {{address}}        — Random street address
 *   {{country}}        — Returns "United States"
 *
 * Plain text (no braces) is used as-is (literal value).
 * Multiple expressions can be combined: "{{firstname}}.{{lastname}}@gmail.com"
 */

// ─── Random Data Pools ──────────────────────────────────────────────────────

const FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Christopher', 'Karen', 'Charles', 'Lisa', 'Daniel', 'Nancy',
  'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley',
  'Steven', 'Dorothy', 'Andrew', 'Kimberly', 'Paul', 'Emily', 'Joshua', 'Donna',
  'Kenneth', 'Michelle', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa',
  'Timothy', 'Deborah', 'Ronald', 'Stephanie', 'Edward', 'Rebecca', 'Jason', 'Sharon',
  'Jeffrey', 'Laura', 'Ryan', 'Cynthia', 'Jacob', 'Kathleen', 'Gary', 'Amy',
];

const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson',
  'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson',
  'White', 'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker',
  'Young', 'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker',
];

const CITIES = [
  'New York', 'Los Angeles', 'Chicago', 'Houston', 'Phoenix', 'Philadelphia',
  'San Antonio', 'San Diego', 'Dallas', 'San Jose', 'Austin', 'Jacksonville',
  'Fort Worth', 'Columbus', 'Charlotte', 'Indianapolis', 'San Francisco',
  'Seattle', 'Denver', 'Nashville', 'Oklahoma City', 'El Paso', 'Washington',
  'Boston', 'Las Vegas', 'Portland', 'Memphis', 'Louisville', 'Baltimore',
  'Milwaukee', 'Albuquerque', 'Tucson', 'Fresno', 'Sacramento', 'Mesa',
  'Kansas City', 'Atlanta', 'Omaha', 'Colorado Springs', 'Raleigh', 'Miami',
  'Minneapolis', 'Tampa', 'New Orleans', 'Cleveland', 'Pittsburgh', 'Cincinnati',
];

const STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
];

const STREET_NAMES = [
  'Main', 'Oak', 'Maple', 'Cedar', 'Elm', 'Pine', 'Walnut', 'Washington',
  'Lake', 'Hill', 'Park', 'Spring', 'River', 'Church', 'Broad', 'Chestnut',
  'Highland', 'Forest', 'Ridge', 'Valley', 'Sunset', 'Meadow', 'Liberty',
];

const STREET_SUFFIXES = ['St', 'Ave', 'Blvd', 'Dr', 'Ln', 'Rd', 'Way', 'Ct', 'Pl'];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomString(length: number): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

function randomDigits(length: number): string {
  let result = '';
  for (let i = 0; i < length; i++) {
    result += Math.floor(Math.random() * 10).toString();
  }
  return result;
}

// ─── Jigging Functions ──────────────────────────────────────────────────────

/**
 * Jig an email address — insert random dots, add +suffix, or use catch-all.
 * Example: "john@gmail.com" → "j.o.h.n+abc@gmail.com"
 */
function jigEmail(email: string): string {
  if (!email || !email.includes('@')) return email;
  const [local, domain] = email.split('@');

  // Randomly insert dots into the local part (Gmail ignores dots)
  let jigged = '';
  for (let i = 0; i < local.length; i++) {
    jigged += local[i];
    if (i < local.length - 1 && Math.random() > 0.5) {
      jigged += '.';
    }
  }

  // Optionally add a +suffix
  if (Math.random() > 0.4) {
    jigged += '+' + randomString(randInt(2, 5));
  }

  return `${jigged}@${domain}`;
}

/**
 * Jig a street address — abbreviate, add Apt/Unit, etc.
 * Example: "123 Main Street" → "123 Main St Apt 4B"
 */
function jigAddress(address: string): string {
  if (!address) return address;

  let jigged = address
    .replace(/\bStreet\b/i, pick(['St', 'St.', 'Str']))
    .replace(/\bAvenue\b/i, pick(['Ave', 'Ave.', 'Av']))
    .replace(/\bBoulevard\b/i, pick(['Blvd', 'Blvd.']))
    .replace(/\bDrive\b/i, pick(['Dr', 'Dr.']))
    .replace(/\bLane\b/i, pick(['Ln', 'Ln.']))
    .replace(/\bRoad\b/i, pick(['Rd', 'Rd.']));

  // Optionally add apartment/unit
  if (Math.random() > 0.5) {
    const unit = pick(['Apt', 'Unit', 'Suite', '#']);
    jigged += ` ${unit} ${randInt(1, 999)}`;
  }

  return jigged;
}

/**
 * Jig a name — slight variation (abbreviate, add initial, etc.)
 */
function jigName(name: string): string {
  if (!name) return name;
  const roll = Math.random();
  if (roll < 0.3) {
    // Abbreviate to initial
    return name[0] + '.';
  } else if (roll < 0.5) {
    // Add middle initial
    return name + ' ' + String.fromCharCode(65 + randInt(0, 25)) + '.';
  }
  return name;
}

/**
 * Jig a phone number — generate a different valid-looking number.
 */
function jigPhone(phone: string): string {
  if (!phone) return phone;
  // Generate a new random phone with same area code pattern
  const area = phone.replace(/\D/g, '').slice(0, 3) || randomDigits(3);
  return `(${area}) ${randomDigits(3)}-${randomDigits(4)}`;
}

// ─── Expression Evaluator ───────────────────────────────────────────────────

/** The regex that matches {{expression}} or {{expression:arg}} */
const EXPR_REGEX = /\{\{([^}]+)\}\}/g;

/**
 * Evaluate a single expression token (without braces).
 * @param expr — The expression string, e.g., "firstname", "catchall:domain.com"
 * @param currentValue — The current field value (used for jigging)
 * @param fieldName — The profile field name (used for context-aware random)
 */
function evaluateToken(expr: string, currentValue: string, fieldName: string): string {
  const [command, ...argParts] = expr.split(':');
  const arg = argParts.join(':'); // Rejoin in case arg contains colons
  const cmd = command.toLowerCase().trim();

  switch (cmd) {
    // ─── Jigging ──────────────────────────────────
    case 'jig':
      return jigFieldValue(currentValue, fieldName);

    // ─── Random generators ────────────────────────
    case 'random':
      return randomForField(fieldName);

    case 'firstname':
      return pick(FIRST_NAMES);

    case 'lastname':
      return pick(LAST_NAMES);

    case 'fullname':
      return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;

    case 'email': {
      const domain = arg || 'gmail.com';
      const first = pick(FIRST_NAMES).toLowerCase();
      const last = pick(LAST_NAMES).toLowerCase();
      return `${first}.${last}${randInt(1, 999)}@${domain}`;
    }

    case 'catchall': {
      const caDomain = arg || 'example.com';
      return `${randomString(randInt(6, 10))}@${caDomain}`;
    }

    case 'phone':
      return `(${randomDigits(3)}) ${randomDigits(3)}-${randomDigits(4)}`;

    case 'city':
      return pick(CITIES);

    case 'state':
      return pick(STATES);

    case 'zip':
      return randomDigits(5);

    case 'address':
      return `${randInt(100, 9999)} ${pick(STREET_NAMES)} ${pick(STREET_SUFFIXES)}`;

    case 'country':
      return 'United States';

    case 'literal':
      return arg;

    default:
      // Unknown expression — return as-is
      return `{{${expr}}}`;
  }
}

/**
 * Context-aware jig — picks the right jig function based on field name.
 */
function jigFieldValue(value: string, fieldName: string): string {
  const fn = fieldName.toLowerCase();
  if (fn.includes('email')) return jigEmail(value);
  if (fn.includes('address') && !fn.includes('city') && !fn.includes('state') && !fn.includes('zip')) {
    return jigAddress(value);
  }
  if (fn.includes('firstname') || fn.includes('lastname')) return jigName(value);
  if (fn.includes('phone')) return jigPhone(value);
  // Default: return value as-is (no jig available for this field type)
  return value;
}

/**
 * Context-aware random — picks the right random function based on field name.
 */
function randomForField(fieldName: string): string {
  const fn = fieldName.toLowerCase();
  if (fn.includes('firstname')) return pick(FIRST_NAMES);
  if (fn.includes('lastname')) return pick(LAST_NAMES);
  if (fn.includes('email')) {
    return `${pick(FIRST_NAMES).toLowerCase()}.${pick(LAST_NAMES).toLowerCase()}${randInt(1, 999)}@gmail.com`;
  }
  if (fn.includes('phone')) return `(${randomDigits(3)}) ${randomDigits(3)}-${randomDigits(4)}`;
  if (fn.includes('city')) return pick(CITIES);
  if (fn.includes('state')) return pick(STATES);
  if (fn.includes('zip')) return randomDigits(5);
  if (fn.includes('address1') || fn === 'address') {
    return `${randInt(100, 9999)} ${pick(STREET_NAMES)} ${pick(STREET_SUFFIXES)}`;
  }
  if (fn.includes('address2')) return `Apt ${randInt(1, 999)}`;
  if (fn.includes('country')) return 'United States';
  // Fallback: random short string
  return randomString(8);
}

// ─── Public API ─────────────────────────────────────────────────────────────

/**
 * Evaluate an expression string, replacing all {{...}} tokens.
 *
 * @param expression — The expression string, e.g., "{{firstname}}.{{lastname}}@gmail.com"
 * @param currentValue — The current field value (used by {{jig}})
 * @param fieldName — The profile field name (used for context-aware {{random}})
 * @returns The evaluated string with all expressions resolved.
 */
export function evaluateExpression(
  expression: string,
  currentValue: string = '',
  fieldName: string = ''
): string {
  if (!expression) return currentValue;

  // If no expressions found, treat the whole string as a literal value
  if (!EXPR_REGEX.test(expression)) return expression;

  // Reset regex state (since we used .test() above)
  EXPR_REGEX.lastIndex = 0;

  return expression.replace(EXPR_REGEX, (_match, token: string) => {
    return evaluateToken(token, currentValue, fieldName);
  });
}

/**
 * Apply a field expressions map to a profile data object.
 * Only fields present in the map are transformed.
 *
 * @param fieldExpressions — Map of field name → expression string
 * @param profileData — The current profile data (used for jig values)
 * @returns A new partial profile data object with expressions evaluated.
 */
export function applyExpressions(
  fieldExpressions: Record<string, string>,
  profileData: Record<string, string> = {}
): Record<string, string> {
  const result: Record<string, string> = {};

  for (const [fieldName, expression] of Object.entries(fieldExpressions)) {
    if (!expression) continue;
    const currentValue = profileData[fieldName] || '';
    result[fieldName] = evaluateExpression(expression, currentValue, fieldName);
  }

  return result;
}

/**
 * Get a list of all available expression tokens for the UI.
 */
export function getAvailableExpressions(): { token: string; description: string; example: string }[] {
  return [
    { token: '{{jig}}', description: 'Jig the current field value (dots in email, abbreviate address, etc.)', example: 'john@gmail.com → j.o.hn+abc@gmail.com' },
    { token: '{{random}}', description: 'Generate a random value based on the field type', example: 'Auto-detects field (name, email, phone, etc.)' },
    { token: '{{firstname}}', description: 'Random first name', example: 'James, Mary, Robert...' },
    { token: '{{lastname}}', description: 'Random last name', example: 'Smith, Johnson, Williams...' },
    { token: '{{fullname}}', description: 'Random first + last name', example: 'James Smith' },
    { token: '{{email:domain}}', description: 'Random email at a specific domain', example: '{{email:gmail.com}} → james.smith42@gmail.com' },
    { token: '{{catchall:domain}}', description: 'Random catch-all email', example: '{{catchall:mysite.com}} → xkqpwm@mysite.com' },
    { token: '{{phone}}', description: 'Random US phone number', example: '(555) 123-4567' },
    { token: '{{city}}', description: 'Random US city', example: 'New York, Chicago, Austin...' },
    { token: '{{state}}', description: 'Random US state abbreviation', example: 'NY, CA, TX...' },
    { token: '{{zip}}', description: 'Random 5-digit zip code', example: '10234' },
    { token: '{{address}}', description: 'Random street address', example: '1234 Oak Ave' },
    { token: '{{country}}', description: 'Returns "United States"', example: 'United States' },
    { token: '{{literal:text}}', description: 'Use the literal text as-is', example: '{{literal:John}} → John' },
  ];
}

/** The profile fields that can have expressions applied */
export const EXPRESSIBLE_FIELDS: { key: string; label: string }[] = [
  { key: 'shippingFirstName', label: 'Shipping First Name' },
  { key: 'shippingLastName', label: 'Shipping Last Name' },
  { key: 'shippingEmail', label: 'Shipping Email' },
  { key: 'shippingPhone', label: 'Shipping Phone' },
  { key: 'shippingAddress1', label: 'Shipping Address 1' },
  { key: 'shippingAddress2', label: 'Shipping Address 2' },
  { key: 'shippingCity', label: 'Shipping City' },
  { key: 'shippingState', label: 'Shipping State' },
  { key: 'shippingZip', label: 'Shipping Zip' },
  { key: 'shippingCountry', label: 'Shipping Country' },
  { key: 'billingFirstName', label: 'Billing First Name' },
  { key: 'billingLastName', label: 'Billing Last Name' },
  { key: 'billingEmail', label: 'Billing Email' },
  { key: 'billingPhone', label: 'Billing Phone' },
  { key: 'billingAddress1', label: 'Billing Address 1' },
  { key: 'billingAddress2', label: 'Billing Address 2' },
  { key: 'billingCity', label: 'Billing City' },
  { key: 'billingState', label: 'Billing State' },
  { key: 'billingZip', label: 'Billing Zip' },
  { key: 'billingCountry', label: 'Billing Country' },
];
