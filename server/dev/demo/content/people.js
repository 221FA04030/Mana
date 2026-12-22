/**
 * Demo people. All invented; the .invalid addresses can never receive mail.
 * Every account signs in with DEMO_PASSWORD from server/.env.
 */
export const LOGINS = {
  admin: 'admin@sample.invalid',
  owner: 'owner@sample.invalid',
  user: 'user@sample.invalid',
};

/** key: [name, role, locality, email name] */
export const PEOPLE = {
  admin: ['Mana Demo Admin', 'admin', 'Gandhi Chowk', 'admin'],
  // Business owners
  owner: ['Venkata Lakshmi Kolli', 'owner', 'Gandhi Chowk', 'owner'],
  prasad: ['Durga Prasad Yarlagadda', 'owner', 'Bose Road', 'prasad'],
  jyothi: ['Jyothi Sree Mannava', 'owner', 'Morrispet', 'jyothi'],
  imran: ['Imran Shaik', 'owner', 'Kothapet', 'imran'],
  satya: ['Satyanarayana Gudipati', 'owner', 'Chenchupet', 'satya'],
  hema: ['Hemalatha Bodapati', 'owner', 'Nazirpet', 'hema'],
  john: ['John Wesley Pilli', 'owner', 'Morrispet', 'john'],
  ravi: ['Ravi Shankar Tummala', 'owner', 'Bose Road', 'ravi'],
  // Everyone else; several also run a shop or offer a service
  user: ['Sai Charan Vemuri', 'user', 'Morrispet', 'user'],
  anusha: ['Anusha Reddy', 'owner', 'Chenchupet', 'anusha'],
  kishore: ['Kishore Babu', 'owner', 'Kothapet', 'kishore'],
  meena: ['Meenakshi Nanduri', 'owner', 'Gandhi Chowk', 'meena'],
  nagur: ['Nagur Vali', 'owner', 'Nazirpet', 'nagur'],
  swathi: ['Swathi Chowdary', 'owner', 'Bose Road', 'swathi'],
  teja: ['Teja Kiran', 'owner', 'Morrispet', 'teja'],
  bhavani: ['Bhavani Shankar', 'owner', 'Kothapet', 'bhavani'],
  rehana: ['Rehana Sultana', 'owner', 'Chenchupet', 'rehana'],
  gopi: ['Gopi Krishna', 'owner', 'Nazirpet', 'gopi'],
  lavanya: ['Lavanya Priya', 'user', 'Morrispet', 'lavanya'],
  arjun: ['Arjun Rao', 'user', 'Bose Road', 'arjun'],
  fatima: ['Fatima Noor', 'user', 'Kothapet', 'fatima'],
  sandeep: ['Sandeep Kumar', 'user', 'Chenchupet', 'sandeep'],
  news: ['Mana Demo News', 'user', 'Gandhi Chowk', 'news'],
  // Just joined: shows what an account with nothing in it looks like.
  newcomer: ['Harika Devi', 'user', null, 'newcomer'],
};
