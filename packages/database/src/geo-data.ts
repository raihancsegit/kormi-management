import { GeoUnit } from '@kormi/shared-types';

export const DIVISIONS: GeoUnit[] = [
  { id: 'div-dhaka', name: 'Dhaka', bn_name: 'ঢাকা', level: 'DIVISION', code: 'DHK', cadre_count: 85400, activity_level: 'high' },
  { id: 'div-chattogram', name: 'Chattogram', bn_name: 'চট্টগ্রাম', level: 'DIVISION', code: 'CTG', cadre_count: 72100, activity_level: 'high' },
  { id: 'div-rajshahi', name: 'Rajshahi', bn_name: 'রাজশাহী', level: 'DIVISION', code: 'RAJ', cadre_count: 51200, activity_level: 'medium' },
  { id: 'div-khulna', name: 'Khulna', bn_name: 'খুলনা', level: 'DIVISION', code: 'KHL', cadre_count: 46800, activity_level: 'medium' },
  { id: 'div-barishal', name: 'Barishal', bn_name: 'বরিশাল', level: 'DIVISION', code: 'BAR', cadre_count: 28400, activity_level: 'low' },
  { id: 'div-sylhet', name: 'Sylhet', bn_name: 'সিলেট', level: 'DIVISION', code: 'SYL', cadre_count: 36700, activity_level: 'high' },
  { id: 'div-rangpur', name: 'Rangpur', bn_name: 'রংপুর', level: 'DIVISION', code: 'RNG', cadre_count: 39500, activity_level: 'medium' },
  { id: 'div-mymensingh', name: 'Mymensingh', bn_name: 'ময়মনসিংহ', level: 'DIVISION', code: 'MYM', cadre_count: 24150, activity_level: 'medium' }
];

export const DISTRICTS: GeoUnit[] = [
  // Dhaka Division (13 Districts)
  { id: 'dist-dhaka', name: 'Dhaka', bn_name: 'ঢাকা', level: 'DISTRICT', parent_id: 'div-dhaka', code: '26', cadre_count: 34500, activity_level: 'high' },
  { id: 'dist-gazipur', name: 'Gazipur', bn_name: 'গাজীপুর', level: 'DISTRICT', parent_id: 'div-dhaka', code: '33', cadre_count: 8900, activity_level: 'high' },
  { id: 'dist-narayanganj', name: 'Narayanganj', bn_name: 'নারায়ণগঞ্জ', level: 'DISTRICT', parent_id: 'div-dhaka', code: '67', cadre_count: 7800, activity_level: 'high' },
  { id: 'dist-tangail', name: 'Tangail', bn_name: 'টাঙ্গাইল', level: 'DISTRICT', parent_id: 'div-dhaka', code: '93', cadre_count: 6200, activity_level: 'medium' },
  { id: 'dist-faridpur', name: 'Faridpur', bn_name: 'ফরিদপুর', level: 'DISTRICT', parent_id: 'div-dhaka', code: '29', cadre_count: 4500, activity_level: 'medium' },
  { id: 'dist-manikganj', name: 'Manikganj', bn_name: 'মানিকগঞ্জ', level: 'DISTRICT', parent_id: 'div-dhaka', code: '56', cadre_count: 3800, activity_level: 'medium' },
  { id: 'dist-munshiganj', name: 'Munshiganj', bn_name: 'মুন্সীগঞ্জ', level: 'DISTRICT', parent_id: 'div-dhaka', code: '59', cadre_count: 4100, activity_level: 'medium' },
  { id: 'dist-narsingdi', name: 'Narsingdi', bn_name: 'নরসিংদী', level: 'DISTRICT', parent_id: 'div-dhaka', code: '68', cadre_count: 5300, activity_level: 'high' },
  { id: 'dist-gopalganj', name: 'Gopalganj', bn_name: 'গোপালগঞ্জ', level: 'DISTRICT', parent_id: 'div-dhaka', code: '35', cadre_count: 2900, activity_level: 'low' },
  { id: 'dist-kishoreganj', name: 'Kishoreganj', bn_name: 'কিশোরগঞ্জ', level: 'DISTRICT', parent_id: 'div-dhaka', code: '48', cadre_count: 4200, activity_level: 'medium' },
  { id: 'dist-madaripur', name: 'Madaripur', bn_name: 'মাদারীপুর', level: 'DISTRICT', parent_id: 'div-dhaka', code: '54', cadre_count: 2700, activity_level: 'medium' },
  { id: 'dist-rajbari', name: 'Rajbari', bn_name: 'রাজবাড়ী', level: 'DISTRICT', parent_id: 'div-dhaka', code: '82', cadre_count: 2200, activity_level: 'medium' },
  { id: 'dist-shariatpur', name: 'Shariatpur', bn_name: 'শরীয়তপুর', level: 'DISTRICT', parent_id: 'div-dhaka', code: '86', cadre_count: 2300, activity_level: 'low' },

  // Chattogram Division (11 Districts)
  { id: 'dist-chattogram', name: 'Chattogram', bn_name: 'চট্টগ্রাম', level: 'DISTRICT', parent_id: 'div-chattogram', code: '15', cadre_count: 28500, activity_level: 'high' },
  { id: 'dist-coxsbazar', name: "Cox's Bazar", bn_name: 'কক্সবাজার', level: 'DISTRICT', parent_id: 'div-chattogram', code: '22', cadre_count: 6700, activity_level: 'high' },
  { id: 'dist-cumilla', name: 'Cumilla', bn_name: 'কুমিল্লা', level: 'DISTRICT', parent_id: 'div-chattogram', code: '19', cadre_count: 11200, activity_level: 'high' },
  { id: 'dist-feni', name: 'Feni', bn_name: 'ফেনী', level: 'DISTRICT', parent_id: 'div-chattogram', code: '30', cadre_count: 4800, activity_level: 'high' },
  { id: 'dist-brahmanbaria', name: 'Brahmanbaria', bn_name: 'ব্রাহ্মণবাড়িয়া', level: 'DISTRICT', parent_id: 'div-chattogram', code: '12', cadre_count: 5900, activity_level: 'medium' },
  { id: 'dist-chandpur', name: 'Chandpur', bn_name: 'চাঁদপুর', level: 'DISTRICT', parent_id: 'div-chattogram', code: '13', cadre_count: 5100, activity_level: 'medium' },
  { id: 'dist-noakhali', name: 'Noakhali', bn_name: 'নোয়াখালী', level: 'DISTRICT', parent_id: 'div-chattogram', code: '75', cadre_count: 6400, activity_level: 'high' },
  { id: 'dist-lakshmipur', name: 'Lakshmipur', bn_name: 'লক্ষ্মীপুর', level: 'DISTRICT', parent_id: 'div-chattogram', code: '51', cadre_count: 3600, activity_level: 'medium' },
  { id: 'dist-khagrachhari', name: 'Khagrachhari', bn_name: 'খাগড়াছড়ি', level: 'DISTRICT', parent_id: 'div-chattogram', code: '46', cadre_count: 1800, activity_level: 'medium' },
  { id: 'dist-rangamati', name: 'Rangamati', bn_name: 'রাঙ্গামাটি', level: 'DISTRICT', parent_id: 'div-chattogram', code: '84', cadre_count: 1700, activity_level: 'low' },
  { id: 'dist-bandarban', name: 'Bandarban', bn_name: 'বান্দরবান', level: 'DISTRICT', parent_id: 'div-chattogram', code: '03', cadre_count: 1400, activity_level: 'low' },

  // Rajshahi Division (8 Districts)
  { id: 'dist-rajshahi', name: 'Rajshahi', bn_name: 'রাজশাহী', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '81', cadre_count: 13500, activity_level: 'high' },
  { id: 'dist-bogura', name: 'Bogura', bn_name: 'বগুড়া', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '10', cadre_count: 12200, activity_level: 'high' },
  { id: 'dist-pabna', name: 'Pabna', bn_name: 'পাবনা', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '76', cadre_count: 7100, activity_level: 'medium' },
  { id: 'dist-sirajganj', name: 'Sirajganj', bn_name: 'সিরাজগঞ্জ', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '88', cadre_count: 6800, activity_level: 'medium' },
  { id: 'dist-naogaon', name: 'Naogaon', bn_name: 'নওগাঁ', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '64', cadre_count: 5400, activity_level: 'medium' },
  { id: 'dist-natore', name: 'Natore', bn_name: 'নাটোর', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '69', cadre_count: 4200, activity_level: 'medium' },
  { id: 'dist-chapai-nawabganj', name: 'Chapai Nawabganj', bn_name: 'চাঁপাইনবাবগঞ্জ', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '70', cadre_count: 3600, activity_level: 'medium' },
  { id: 'dist-joypurhat', name: 'Joypurhat', bn_name: 'জয়পুরহাট', level: 'DISTRICT', parent_id: 'div-rajshahi', code: '38', cadre_count: 2400, activity_level: 'medium' },

  // Khulna Division (10 Districts)
  { id: 'dist-khulna', name: 'Khulna', bn_name: 'খুলনা', level: 'DISTRICT', parent_id: 'div-khulna', code: '47', cadre_count: 14200, activity_level: 'high' },
  { id: 'dist-jashore', name: 'Jashore', bn_name: 'যশোর', level: 'DISTRICT', parent_id: 'div-khulna', code: '41', cadre_count: 9800, activity_level: 'high' },
  { id: 'dist-kushtia', name: 'Kushtia', bn_name: 'কুষ্টিয়া', level: 'DISTRICT', parent_id: 'div-khulna', code: '50', cadre_count: 6200, activity_level: 'medium' },
  { id: 'dist-satkhira', name: 'Satkhira', bn_name: 'সাতক্ষীরা', level: 'DISTRICT', parent_id: 'div-khulna', code: '87', cadre_count: 5100, activity_level: 'medium' },
  { id: 'dist-jhenaidah', name: 'Jhenaidah', bn_name: 'ঝিনাইদহ', level: 'DISTRICT', parent_id: 'div-khulna', code: '44', cadre_count: 4300, activity_level: 'medium' },
  { id: 'dist-chuadanga', name: 'Chuadanga', bn_name: 'চুয়াডাঙ্গা', level: 'DISTRICT', parent_id: 'div-khulna', code: '18', cadre_count: 3200, activity_level: 'medium' },
  { id: 'dist-bagerhat', name: 'Bagerhat', bn_name: 'বাগেরহাট', level: 'DISTRICT', parent_id: 'div-khulna', code: '05', cadre_count: 3400, activity_level: 'medium' },
  { id: 'dist-magura', name: 'Magura', bn_name: 'মাগুরা', level: 'DISTRICT', parent_id: 'div-khulna', code: '55', cadre_count: 2100, activity_level: 'medium' },
  { id: 'dist-narail', name: 'Narail', bn_name: 'নড়াইল', level: 'DISTRICT', parent_id: 'div-khulna', code: '65', cadre_count: 1900, activity_level: 'medium' },
  { id: 'dist-meherpur', name: 'Meherpur', bn_name: 'মেহেরপুর', level: 'DISTRICT', parent_id: 'div-khulna', code: '57', cadre_count: 1600, activity_level: 'low' },

  // Sylhet Division (4 Districts)
  { id: 'dist-sylhet', name: 'Sylhet', bn_name: 'সিলেট', level: 'DISTRICT', parent_id: 'div-sylhet', code: '91', cadre_count: 18200, activity_level: 'high' },
  { id: 'dist-moulvibazar', name: 'Moulvibazar', bn_name: 'মৌলভীবাজার', level: 'DISTRICT', parent_id: 'div-sylhet', code: '58', cadre_count: 7300, activity_level: 'medium' },
  { id: 'dist-habiganj', name: 'Habiganj', bn_name: 'হবিগঞ্জ', level: 'DISTRICT', parent_id: 'div-sylhet', code: '36', cadre_count: 6100, activity_level: 'medium' },
  { id: 'dist-sunamganj', name: 'Sunamganj', bn_name: 'সুনামগঞ্জ', level: 'DISTRICT', parent_id: 'div-sylhet', code: '90', cadre_count: 5100, activity_level: 'medium' },

  // Barishal Division (6 Districts)
  { id: 'dist-barishal', name: 'Barishal', bn_name: 'বরিশাল', level: 'DISTRICT', parent_id: 'div-barishal', code: '06', cadre_count: 11400, activity_level: 'medium' },
  { id: 'dist-bhola', name: 'Bhola', bn_name: 'ভোলা', level: 'DISTRICT', parent_id: 'div-barishal', code: '09', cadre_count: 4800, activity_level: 'medium' },
  { id: 'dist-patuakhali', name: 'Patuakhali', bn_name: 'পটুয়াখালী', level: 'DISTRICT', parent_id: 'div-barishal', code: '78', cadre_count: 4200, activity_level: 'medium' },
  { id: 'dist-pirojpur', name: 'Pirojpur', bn_name: 'পিরোজপুর', level: 'DISTRICT', parent_id: 'div-barishal', code: '79', cadre_count: 3100, activity_level: 'low' },
  { id: 'dist-barguna', name: 'Barguna', bn_name: 'বরগুনা', level: 'DISTRICT', parent_id: 'div-barishal', code: '04', cadre_count: 2800, activity_level: 'low' },
  { id: 'dist-jhalakathi', name: 'Jhalakathi', bn_name: 'ঝালকাঠি', level: 'DISTRICT', parent_id: 'div-barishal', code: '42', cadre_count: 2100, activity_level: 'low' },

  // Rangpur Division (8 Districts)
  { id: 'dist-rangpur', name: 'Rangpur', bn_name: 'রংপুর', level: 'DISTRICT', parent_id: 'div-rangpur', code: '85', cadre_count: 12100, activity_level: 'high' },
  { id: 'dist-dinajpur', name: 'Dinajpur', bn_name: 'দিনাজপুর', level: 'DISTRICT', parent_id: 'div-rangpur', code: '27', cadre_count: 8900, activity_level: 'medium' },
  { id: 'dist-gaibandha', name: 'Gaibandha', bn_name: 'গাইবান্ধা', level: 'DISTRICT', parent_id: 'div-rangpur', code: '32', cadre_count: 5300, activity_level: 'medium' },
  { id: 'dist-kurigram', name: 'Kurigram', bn_name: 'কুড়িগ্রাম', level: 'DISTRICT', parent_id: 'div-rangpur', code: '49', cadre_count: 4600, activity_level: 'medium' },
  { id: 'dist-nilphamari', name: 'Nilphamari', bn_name: 'নীলফামারী', level: 'DISTRICT', parent_id: 'div-rangpur', code: '73', cadre_count: 3800, activity_level: 'medium' },
  { id: 'dist-thakurgaon', name: 'Thakurgaon', bn_name: 'ঠাকুরগাঁও', level: 'DISTRICT', parent_id: 'div-rangpur', code: '94', cadre_count: 2900, activity_level: 'medium' },
  { id: 'dist-lalmonirhat', name: 'Lalmonirhat', bn_name: 'লালমনিরহাট', level: 'DISTRICT', parent_id: 'div-rangpur', code: '52', cadre_count: 2400, activity_level: 'low' },
  { id: 'dist-panchagarh', name: 'Panchagarh', bn_name: 'পঞ্চগড়', level: 'DISTRICT', parent_id: 'div-rangpur', code: '77', cadre_count: 1900, activity_level: 'low' },

  // Mymensingh Division (4 Districts)
  { id: 'dist-mymensingh', name: 'Mymensingh', bn_name: 'ময়মনসিংহ', level: 'DISTRICT', parent_id: 'div-mymensingh', code: '61', cadre_count: 11900, activity_level: 'high' },
  { id: 'dist-jamalpur', name: 'Jamalpur', bn_name: 'জামালপুর', level: 'DISTRICT', parent_id: 'div-mymensingh', code: '39', cadre_count: 5700, activity_level: 'medium' },
  { id: 'dist-netrokona', name: 'Netrokona', bn_name: 'নেত্রকোণা', level: 'DISTRICT', parent_id: 'div-mymensingh', code: '72', cadre_count: 4100, activity_level: 'medium' },
  { id: 'dist-sherpur', name: 'Sherpur', bn_name: 'শেরপুর', level: 'DISTRICT', parent_id: 'div-mymensingh', code: '89', cadre_count: 2450, activity_level: 'low' }
];

export const SAMPLE_UPAZILAS: GeoUnit[] = [
  // Dhaka District Upazilas / Thanas
  { id: 'upz-dhanmondi', name: 'Dhanmondi', bn_name: 'ধানমন্ডি', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 2800 },
  { id: 'upz-mirpur', name: 'Mirpur', bn_name: 'মিরপুর', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 4900 },
  { id: 'upz-uttara', name: 'Uttara', bn_name: 'উত্তরা', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 3600 },
  { id: 'upz-gulshan', name: 'Gulshan', bn_name: 'গুলশান', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 2400 },
  { id: 'upz-savar', name: 'Savar', bn_name: 'সাভার', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 4200 },
  { id: 'upz-dhamrai', name: 'Dhamrai', bn_name: 'ধামরাই', level: 'UPAZILA', parent_id: 'dist-dhaka', cadre_count: 1950 },

  // Chattogram Upazilas
  { id: 'upz-kotwali-ctg', name: 'Kotwali', bn_name: 'কোতোয়ালী', level: 'UPAZILA', parent_id: 'dist-chattogram', cadre_count: 3100 },
  { id: 'upz-hathazari', name: 'Hathazari', bn_name: 'হাটহাজারী', level: 'UPAZILA', parent_id: 'dist-chattogram', cadre_count: 2400 },
  { id: 'upz-sitakunda', name: 'Sitakunda', bn_name: 'সীতাকুণ্ড', level: 'UPAZILA', parent_id: 'dist-chattogram', cadre_count: 2150 },

  // Bogura Upazilas
  { id: 'upz-bogura-sadar', name: 'Bogura Sadar', bn_name: 'বগুড়া সদর', level: 'UPAZILA', parent_id: 'dist-bogura', cadre_count: 3400 },
  { id: 'upz-shibganj', name: 'Shibganj', bn_name: 'শিবগঞ্জ', level: 'UPAZILA', parent_id: 'dist-bogura', cadre_count: 2200 },

  // Sylhet Upazilas
  { id: 'upz-sylhet-sadar', name: 'Sylhet Sadar', bn_name: 'সিলেট সদর', level: 'UPAZILA', parent_id: 'dist-sylhet', cadre_count: 3800 },
  { id: 'upz-beanibazar', name: 'Beanibazar', bn_name: 'বিয়ানীবাজার', level: 'UPAZILA', parent_id: 'dist-sylhet', cadre_count: 1900 }
];

export const SAMPLE_UNIONS: GeoUnit[] = [
  { id: 'uni-kakrail-ward', name: 'Ward 19', bn_name: '১৯ নং কাকরাইল ওয়ার্ড', level: 'UNION', parent_id: 'upz-dhanmondi', cadre_count: 450 },
  { id: 'uni-mirpur-10', name: 'Ward 14', bn_name: '১৪ নং মিরপুর ওয়ার্ড', level: 'UNION', parent_id: 'upz-mirpur', cadre_count: 620 },
  { id: 'uni-savar-union', name: 'Tetuljhora', bn_name: 'তেঁতুলঝোড়া ইউনিয়ন', level: 'UNION', parent_id: 'upz-savar', cadre_count: 510 },
  { id: 'uni-hathazari-sadar', name: 'Fatehpur', bn_name: 'ফতেহপুর ইউনিয়ন', level: 'UNION', parent_id: 'upz-hathazari', cadre_count: 380 }
];
