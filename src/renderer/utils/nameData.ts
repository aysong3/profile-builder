/**
 * Lists of real first and last names for profile jigging.
 */

export const FIRST_NAMES = [
  'James', 'Mary', 'Robert', 'Patricia', 'John', 'Jennifer', 'Michael', 'Linda',
  'David', 'Elizabeth', 'William', 'Barbara', 'Richard', 'Susan', 'Joseph', 'Jessica',
  'Thomas', 'Sarah', 'Christopher', 'Karen', 'Charles', 'Lisa', 'Daniel', 'Nancy',
  'Matthew', 'Betty', 'Anthony', 'Margaret', 'Mark', 'Sandra', 'Donald', 'Ashley',
  'Steven', 'Dorothy', 'Andrew', 'Kimberly', 'Paul', 'Emily', 'Joshua', 'Donna',
  'Kenneth', 'Michelle', 'Kevin', 'Carol', 'Brian', 'Amanda', 'George', 'Melissa',
  'Timothy', 'Deborah', 'Ronald', 'Stephanie', 'Edward', 'Rebecca', 'Jason', 'Sharon',
  'Jeffrey', 'Laura', 'Ryan', 'Cynthia', 'Jacob', 'Kathleen', 'Gary', 'Amy',
  'Nicholas', 'Angela', 'Eric', 'Shirley', 'Jonathan', 'Anna', 'Stephen', 'Brenda',
  'Larry', 'Pamela', 'Justin', 'Emma', 'Scott', 'Nicole', 'Brandon', 'Helen',
  'Benjamin', 'Samantha', 'Samuel', 'Katherine', 'Raymond', 'Christine', 'Gregory', 'Debra',
  'Frank', 'Rachel', 'Alexander', 'Carolyn', 'Patrick', 'Janet', 'Jack', 'Catherine',
  'Dennis', 'Maria', 'Jerry', 'Heather', 'Tyler', 'Diane', 'Aaron', 'Ruth',
  'Jose', 'Julie', 'Nathan', 'Olivia', 'Henry', 'Joyce', 'Peter', 'Virginia',
  'Adam', 'Victoria', 'Douglas', 'Kelly', 'Zachary', 'Lauren', 'Walter', 'Christina',
  'Kyle', 'Joan', 'Noah', 'Evelyn', 'Ethan', 'Judith', 'Jeremy', 'Megan',
  'Harold', 'Andrea', 'Keith', 'Cheryl', 'Christian', 'Hannah', 'Roger', 'Jacqueline',
  'Gerald', 'Martha', 'Carl', 'Gloria', 'Terry', 'Teresa', 'Sean', 'Ann',
  'Austin', 'Sara', 'Arthur', 'Madison', 'Lawrence', 'Frances', 'Jesse', 'Kathryn',
  'Dylan', 'Janice', 'Bryan', 'Jean', 'Joe', 'Abigail', 'Jordan', 'Alice',
  'Billy', 'Judy', 'Bruce', 'Sophia', 'Albert', 'Grace', 'Willie', 'Denise',
  'Gabriel', 'Amber', 'Logan', 'Doris', 'Alan', 'Marilyn', 'Juan', 'Danielle',
  'Wayne', 'Beverly', 'Elijah', 'Isabella', 'Randy', 'Theresa', 'Roy', 'Diana',
  'Vincent', 'Natalie', 'Ralph', 'Brittany', 'Eugene', 'Charlotte', 'Russell', 'Marie',
  'Bobby', 'Kayla', 'Mason', 'Alexis', 'Philip', 'Lori',
];

export const LAST_NAMES = [
  'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis',
  'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas',
  'Taylor', 'Moore', 'Jackson', 'Martin', 'Lee', 'Perez', 'Thompson', 'White',
  'Harris', 'Sanchez', 'Clark', 'Ramirez', 'Lewis', 'Robinson', 'Walker', 'Young',
  'Allen', 'King', 'Wright', 'Scott', 'Torres', 'Nguyen', 'Hill', 'Flores',
  'Green', 'Adams', 'Nelson', 'Baker', 'Hall', 'Rivera', 'Campbell', 'Mitchell',
  'Carter', 'Roberts', 'Gomez', 'Phillips', 'Evans', 'Turner', 'Diaz', 'Parker',
  'Cruz', 'Edwards', 'Collins', 'Reyes', 'Stewart', 'Morris', 'Morales', 'Murphy',
  'Cook', 'Rogers', 'Gutierrez', 'Ortiz', 'Morgan', 'Cooper', 'Peterson', 'Bailey',
  'Reed', 'Kelly', 'Howard', 'Ramos', 'Kim', 'Cox', 'Ward', 'Richardson',
  'Watson', 'Brooks', 'Chavez', 'Wood', 'James', 'Bennett', 'Gray', 'Mendoza',
  'Ruiz', 'Hughes', 'Price', 'Alvarez', 'Castillo', 'Sanders', 'Patel', 'Myers',
  'Long', 'Ross', 'Foster', 'Jimenez', 'Powell', 'Jenkins', 'Perry', 'Russell',
  'Sullivan', 'Bell', 'Coleman', 'Butler', 'Henderson', 'Barnes', 'Gonzales', 'Fisher',
  'Vasquez', 'Simmons', 'Griffin', 'Franco', 'Murray', 'Chen', 'Bryant', 'Alexander',
  'Mason', 'Boyd', 'Kennedy', 'Wells', 'Stone', 'Hart', 'Stevens', 'Walsh',
  'Fox', 'Burns', 'Harrison', 'Lynch', 'Dean', 'Gilbert', 'Garrett', 'Romero',
  'Snyder', 'Watts', 'Palmer', 'Graham', 'Burke', 'Hawkins', 'Dunn', 'West',
  'Simpson', 'Lane', 'Duncan', 'Owen', 'Harper', 'Carr', 'Dixon', 'Hunt',
  'Hicks', 'George', 'Lawrence', 'Grant', 'Webb', 'Ellis', 'Park', 'Holland',
];

/** Pick a random item from an array */
export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Generate a random first name */
export function randomFirstName(): string {
  return pickRandom(FIRST_NAMES);
}

/** Generate a random last name */
export function randomLastName(): string {
  return pickRandom(LAST_NAMES);
}

/** Jig a phone number — keep area code (first 3 digits), randomize last 7 */
export function jigPhone(phone: string): string {
  // Strip non-digits
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 0) return phone;

  // Keep the area code (first 3 digits of the 10-digit number)
  let areaCode: string;
  let hasCountryCode = false;

  if (digits.length === 11 && digits[0] === '1') {
    // US number with country code: 1XXXXXXXXXX
    areaCode = digits.slice(1, 4);
    hasCountryCode = true;
  } else if (digits.length >= 10) {
    areaCode = digits.slice(0, 3);
  } else {
    // Short number — just randomize the last 4
    const prefix = digits.slice(0, -4) || '';
    const last4 = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
    return prefix + last4;
  }

  // Generate random last 7 digits (3-digit exchange + 4-digit subscriber)
  const exchange = String(Math.floor(Math.random() * 800) + 200).padStart(3, '0'); // 200-999
  const subscriber = String(Math.floor(Math.random() * 10000)).padStart(4, '0');

  if (hasCountryCode) {
    return `1${areaCode}${exchange}${subscriber}`;
  }
  return `${areaCode}${exchange}${subscriber}`;
}
