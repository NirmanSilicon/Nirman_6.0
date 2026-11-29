import type { Loc } from '../types'

// State → cities [name, lat, lng]. Any other place can be found with the search box on the Map page.
export const STATES: Record<string, [string, number, number][]> = {
  'Andhra Pradesh': [['Visakhapatnam', 17.6868, 83.2185], ['Vijayawada', 16.5062, 80.648], ['Tirupati', 13.6288, 79.4192]],
  'Assam': [['Guwahati', 26.1445, 91.7362], ['Dibrugarh', 27.4728, 94.912]],
  'Bihar': [['Patna', 25.5941, 85.1376], ['Gaya', 24.7914, 85.0002]],
  'Chandigarh': [['Chandigarh', 30.7333, 76.7794]],
  'Chhattisgarh': [['Raipur', 21.2514, 81.6296], ['Bhilai', 21.2167, 81.4333]],
  'Delhi': [['New Delhi', 28.6139, 77.209], ['Nehru Place', 28.5494, 77.2518], ['Lajpat Rai Market', 28.6562, 77.2371]],
  'Goa': [['Panaji', 15.4909, 73.8278], ['Margao', 15.27, 73.9581]],
  'Gujarat': [['Ahmedabad', 23.0225, 72.5714], ['Surat', 21.1702, 72.8311], ['Vadodara', 22.3072, 73.1812], ['Rajkot', 22.3039, 70.8022]],
  'Haryana': [['Gurugram', 28.4595, 77.0266], ['Faridabad', 28.4089, 77.3178], ['Panipat', 29.3909, 76.9635]],
  'Himachal Pradesh': [['Shimla', 31.1048, 77.1734], ['Solan', 30.9084, 77.0999]],
  'Jammu & Kashmir': [['Srinagar', 34.0837, 74.7973], ['Jammu', 32.7266, 74.857]],
  'Jharkhand': [['Ranchi', 23.3441, 85.3096], ['Jamshedpur', 22.8046, 86.2029]],
  'Karnataka': [['Bengaluru', 12.9716, 77.5946], ['Mysuru', 12.2958, 76.6394], ['Mangaluru', 12.9141, 74.856], ['Hubballi', 15.3647, 75.124]],
  'Kerala': [['Kochi', 9.9312, 76.2673], ['Thiruvananthapuram', 8.5241, 76.9366], ['Kozhikode', 11.2588, 75.7804]],
  'Madhya Pradesh': [['Bhopal', 23.2599, 77.4126], ['Indore', 22.7196, 75.8577], ['Jabalpur', 23.1815, 79.9864]],
  'Maharashtra': [['Mumbai', 19.076, 72.8777], ['Pune', 18.5204, 73.8567], ['Nagpur', 21.1458, 79.0882], ['Nashik', 19.9975, 73.7898]],
  'Odisha': [['Bhubaneswar', 20.2961, 85.8245], ['Cuttack', 20.4625, 85.883]],
  'Punjab': [['Ludhiana', 30.901, 75.8573], ['Amritsar', 31.634, 74.8723], ['Jalandhar', 31.326, 75.5762]],
  'Rajasthan': [['Jaipur', 26.9124, 75.7873], ['Jodhpur', 26.2389, 73.0243], ['Udaipur', 24.5854, 73.7125], ['Kota', 25.2138, 75.8648]],
  'Tamil Nadu': [['Chennai', 13.0827, 80.2707], ['Coimbatore', 11.0168, 76.9558], ['Madurai', 9.9252, 78.1198], ['Tiruchirappalli', 10.7905, 78.7047]],
  'Telangana': [['Hyderabad', 17.385, 78.4867], ['Warangal', 17.9689, 79.5941]],
  'Uttar Pradesh': [['Lucknow', 26.8467, 80.9462], ['Noida', 28.5355, 77.391], ['Kanpur', 26.4499, 80.3319], ['Varanasi', 25.3176, 82.9739], ['Agra', 27.1767, 78.0081], ['Ghaziabad', 28.6692, 77.4538]],
  'Uttarakhand': [['Dehradun', 30.3165, 78.0322], ['Haridwar', 29.9457, 78.1642]],
  'West Bengal': [['Kolkata', 22.5726, 88.3639], ['Howrah', 22.5958, 88.2636], ['Siliguri', 26.7271, 88.3953]],
}

export const DEFAULT_LOC: Loc = { label: 'New Delhi, Delhi', state: 'Delhi', city: 'New Delhi', lat: 28.6139, lng: 77.209 }
