/**
 * Where each demo photo comes from. All are on Wikimedia Commons and dedicated to the public domain (CC0 or
 * equal), so they may be shown without credit. `page` is the photo's own page, `file` a web-sized copy.
 */
const commons = (name, path) => ({
  page: `https://commons.wikimedia.org/wiki/File:${name}`,
  file: `https://upload.wikimedia.org/wikipedia/commons/${path}`,
});

export const SOURCES = {
  badminton: commons(
    'Badminton_court_view.jpg',
    'thumb/2/25/Badminton_court_view.jpg/960px-Badminton_court_view.jpg',
  ),
  bajji: commons('Potato_Pakora.JPG', 'thumb/a/ae/Potato_Pakora.JPG/960px-Potato_Pakora.JPG'),
  barber: commons('Barber_chair.jpg', 'thumb/f/f8/Barber_chair.jpg/960px-Barber_chair.jpg'),
  biryani: commons('Mutton_Biryani..JPG', 'thumb/8/88/Mutton_Biryani..JPG/960px-Mutton_Biryani..JPG'),
  blood: commons(
    'Blood_donation_process.jpg',
    'thumb/b/b5/Blood_donation_process.jpg/960px-Blood_donation_process.jpg',
  ),
  books: commons(
    'Strand_Bookstore_shelves.jpg',
    'thumb/f/f2/Strand_Bookstore_shelves.jpg/960px-Strand_Bookstore_shelves.jpg',
  ),
  books2: commons(
    'Stack_of_multicolored_books_on_a_table.jpg',
    'thumb/2/2b/Stack_of_multicolored_books_on_a_table.jpg/960px-Stack_of_multicolored_books_on_a_table.jpg',
  ),
  bread: commons(
    'Sourdough_bread_loaf.jpg',
    'thumb/3/3d/Sourdough_bread_loaf.jpg/960px-Sourdough_bread_loaf.jpg',
  ),
  cake: commons(
    'Chocolate_cake_on_white_plate.jpg',
    'thumb/e/e3/Chocolate_cake_on_white_plate.jpg/960px-Chocolate_cake_on_white_plate.jpg',
  ),
  camera: commons(
    'Nikon_camera_with_a_Nikkor-S_Auto_50mm_lens%2C_Deutsches_Museum.jpg',
    'thumb/4/4b/Nikon_camera_with_a_Nikkor-S_Auto_50mm_lens%2C_Deutsches_Museum.jpg/960px-Nikon_camera_with_a_Nikkor-S_Auto_50mm_lens%2C_Deutsches_Museum.jpg',
  ),
  canal: commons(
    'Clear_water_in_Bansagar_Canal%2C_India_(2025-03-16).jpg',
    'thumb/e/ea/Clear_water_in_Bansagar_Canal%2C_India_(2025-03-16).jpg/960px-Clear_water_in_Bansagar_Canal%2C_India_(2025-03-16).jpg',
  ),
  car: commons(
    'Suzuki_SWIFT_XG_(5BA-ZC83S-VBGE-JHM2)_front.jpg',
    'thumb/3/39/Suzuki_SWIFT_XG_(5BA-ZC83S-VBGE-JHM2)_front.jpg/960px-Suzuki_SWIFT_XG_(5BA-ZC83S-VBGE-JHM2)_front.jpg',
  ),
  car2: commons(
    'Toyota_Kijang_Innova_(First_Generation).jpg',
    'thumb/d/d3/Toyota_Kijang_Innova_(First_Generation).jpg/960px-Toyota_Kijang_Innova_(First_Generation).jpg',
  ),
  car4: commons('XUV500(1).jpg', 'thumb/0/05/XUV500(1).jpg/960px-XUV500(1).jpg'),
  carpenter: commons(
    'Woodworking_tools_-_11-14c_-_Novgorod_Kremlin_Museum.jpg',
    'thumb/e/e9/Woodworking_tools_-_11-14c_-_Novgorod_Kremlin_Museum.jpg/960px-Woodworking_tools_-_11-14c_-_Novgorod_Kremlin_Museum.jpg',
  ),
  chair: commons(
    'Leather_executive_chair.jpg',
    'thumb/d/dc/Leather_executive_chair.jpg/960px-Leather_executive_chair.jpg',
  ),
  cleaning: commons('Broom_image.jpg', 'thumb/b/bd/Broom_image.jpg/960px-Broom_image.jpg'),
  coffee: commons('Memorable_Coffee.jpg', 'thumb/6/66/Memorable_Coffee.jpg/960px-Memorable_Coffee.jpg'),
  college: commons(
    'Computer_lab_at_vgdc.jpg',
    'thumb/c/ca/Computer_lab_at_vgdc.jpg/960px-Computer_lab_at_vgdc.jpg',
  ),
  curry: commons('Dopiaza.JPG', 'thumb/a/ae/Dopiaza.JPG/960px-Dopiaza.JPG'),
  diwali: commons('Kamatchi_Vilakku.jpg', 'thumb/3/34/Kamatchi_Vilakku.jpg/960px-Kamatchi_Vilakku.jpg'),
  dosa: commons(
    'Dosa_with_Chutney_and_Sambhar.jpg',
    'thumb/6/64/Dosa_with_Chutney_and_Sambhar.jpg/960px-Dosa_with_Chutney_and_Sambhar.jpg',
  ),
  electrician: commons(
    'Electricians_fixing_electricity_meter_5.jpg',
    'thumb/2/2d/Electricians_fixing_electricity_meter_5.jpg/960px-Electricians_fixing_electricity_meter_5.jpg',
  ),
  electronics: commons(
    'Electronics_for_sale_in_Andorra_la_Vella.jpg',
    'thumb/b/bd/Electronics_for_sale_in_Andorra_la_Vella.jpg/960px-Electronics_for_sale_in_Andorra_la_Vella.jpg',
  ),
  eyecamp: commons(
    'Reading_Snellen_Chart.jpg',
    'thumb/e/e8/Reading_Snellen_Chart.jpg/960px-Reading_Snellen_Chart.jpg',
  ),
  flowers: commons(
    'Flower_market_Salem.jpg',
    'thumb/0/07/Flower_market_Salem.jpg/960px-Flower_market_Salem.jpg',
  ),
  furniture: commons(
    'Antique_Wooden_Chair_from_Bharat.jpg',
    'thumb/3/3c/Antique_Wooden_Chair_from_Bharat.jpg/960px-Antique_Wooden_Chair_from_Bharat.jpg',
  ),
  guitar: commons(
    'Fender_California_Series_Acoustic_Guitar_(serial_no._CSC10001615)_(2018-04-26_13.21.46_Piqsels.com_id_olkmb).jpg',
    'thumb/6/67/Fender_California_Series_Acoustic_Guitar_(serial_no._CSC10001615)_(2018-04-26_13.21.46_Piqsels.com_id_olkmb).jpg/960px-Fender_California_Series_Acoustic_Guitar_(serial_no._CSC10001615)_(2018-04-26_13.21.46_Piqsels.com_id_olkmb).jpg',
  ),
  hardware: commons(
    'Hand_tools_for_work.jpg',
    'thumb/9/99/Hand_tools_for_work.jpg/960px-Hand_tools_for_work.jpg',
  ),
  hotelroom: commons(
    'Bed_in_hotel_room_4.jpg',
    'thumb/0/06/Bed_in_hotel_room_4.jpg/960px-Bed_in_hotel_room_4.jpg',
  ),
  hotelroom2: commons(
    'Bed_in_hotel_room_6.jpg',
    'thumb/e/e1/Bed_in_hotel_room_6.jpg/960px-Bed_in_hotel_room_6.jpg',
  ),
  house: commons(
    'Pakala_prakasam_Traditional_House-1.jpg',
    'thumb/a/a2/Pakala_prakasam_Traditional_House-1.jpg/960px-Pakala_prakasam_Traditional_House-1.jpg',
  ),
  icecream: commons(
    'Ice_Cream_Dessert_(Unsplash).jpg',
    'thumb/4/4b/Ice_Cream_Dessert_(Unsplash).jpg/960px-Ice_Cream_Dessert_(Unsplash).jpg',
  ),
  icecream2: commons('Punjabi_Kulfi.JPG', 'thumb/1/15/Punjabi_Kulfi.JPG/960px-Punjabi_Kulfi.JPG'),
  idli: commons(
    'Breakfast_idli_sambar.jpg',
    'thumb/c/c3/Breakfast_idli_sambar.jpg/960px-Breakfast_idli_sambar.jpg',
  ),
  jewellery: commons('916_Bangles.jpg', 'thumb/d/db/916_Bangles.jpg/960px-916_Bangles.jpg'),
  juice: commons(
    'Sugar_cane_juice_in_Phnom_Penh_4.jpg',
    'thumb/a/a2/Sugar_cane_juice_in_Phnom_Penh_4.jpg/960px-Sugar_cane_juice_in_Phnom_Penh_4.jpg',
  ),
  kitchen: commons(
    'Ready_to_assemble_kitchen_cabinets.jpg',
    'thumb/1/13/Ready_to_assemble_kitchen_cabinets.jpg/960px-Ready_to_assemble_kitchen_cabinets.jpg',
  ),
  kites: commons(
    'Kite_shop_in_Lucknow.jpg',
    'thumb/e/e9/Kite_shop_in_Lucknow.jpg/960px-Kite_shop_in_Lucknow.jpg',
  ),
  laptop: commons(
    'Desk-laptop-working-technology_(24299511976).jpg',
    'thumb/0/02/Desk-laptop-working-technology_(24299511976).jpg/960px-Desk-laptop-working-technology_(24299511976).jpg',
  ),
  library: commons(
    'People_studying_in_the_Wolfson_Reading_Room_of_Manchester_Central_Library_03.jpg',
    'thumb/a/a9/People_studying_in_the_Wolfson_Reading_Room_of_Manchester_Central_Library_03.jpg/960px-People_studying_in_the_Wolfson_Reading_Room_of_Manchester_Central_Library_03.jpg',
  ),
  livingroom: commons(
    'Furnished_living_room._(Unsplash).jpg',
    'thumb/b/b3/Furnished_living_room._(Unsplash).jpg/960px-Furnished_living_room._(Unsplash).jpg',
  ),
  lobby: commons(
    'Lobby_at_Hotel_Martinez.jpg',
    'thumb/1/1e/Lobby_at_Hotel_Martinez.jpg/960px-Lobby_at_Hotel_Martinez.jpg',
  ),
  marathon: commons(
    'MTN_Kampala_Marathon_2023_starting_point.jpg',
    'thumb/f/f6/MTN_Kampala_Marathon_2023_starting_point.jpg/960px-MTN_Kampala_Marathon_2023_starting_point.jpg',
  ),
  market: commons(
    'Vegetables_at_a_Farmers_Market.jpg',
    'thumb/5/56/Vegetables_at_a_Farmers_Market.jpg/960px-Vegetables_at_a_Farmers_Market.jpg',
  ),
  meals: commons(
    'A_Non_Vegetarian_Thali_in_Karnataka.jpg',
    'thumb/d/d5/A_Non_Vegetarian_Thali_in_Karnataka.jpg/960px-A_Non_Vegetarian_Thali_in_Karnataka.jpg',
  ),
  motorcycle: commons(
    'Royal_Enfield_Himalayan_DB2K5442.jpg',
    'thumb/a/a5/Royal_Enfield_Himalayan_DB2K5442.jpg/960px-Royal_Enfield_Himalayan_DB2K5442.jpg',
  ),
  motorcycle2: commons(
    'Moscow%2C_Bajaj_Pulsar_NS200_red%2C_Oct_2026_01.jpg',
    'thumb/4/4e/Moscow%2C_Bajaj_Pulsar_NS200_red%2C_Oct_2026_01.jpg/960px-Moscow%2C_Bajaj_Pulsar_NS200_red%2C_Oct_2026_01.jpg',
  ),
  music: commons(
    'Le_Badaboum_Paris_concert_stage.jpg',
    'thumb/a/a6/Le_Badaboum_Paris_concert_stage.jpg/960px-Le_Badaboum_Paris_concert_stage.jpg',
  ),
  noodles: commons(
    'Sauce_fried_noodles_of_Gyoza-no-Manshu.jpg',
    'thumb/5/59/Sauce_fried_noodles_of_Gyoza-no-Manshu.jpg/960px-Sauce_fried_noodles_of_Gyoza-no-Manshu.jpg',
  ),
  paddy: commons(
    'Paddy_fields_with_background_of_coconut_tree.jpg',
    'thumb/4/49/Paddy_fields_with_background_of_coconut_tree.jpg/960px-Paddy_fields_with_background_of_coconut_tree.jpg',
  ),
  painter: commons(
    'Painter_paints_a_room_arp.jpg',
    'thumb/7/7c/Painter_paints_a_room_arp.jpg/960px-Painter_paints_a_room_arp.jpg',
  ),
  panipuri: commons(
    'Pani_Puri_in_street_r.jpg',
    'thumb/7/75/Pani_Puri_in_street_r.jpg/960px-Pani_Puri_in_street_r.jpg',
  ),
  pharmacy: commons(
    'Generic_medicines_with_the_yellow_G_stripe_on_pharmacy_shelves%2C_S%C3%A3o_Paulo.jpg',
    'thumb/5/5a/Generic_medicines_with_the_yellow_G_stripe_on_pharmacy_shelves%2C_S%C3%A3o_Paulo.jpg/960px-Generic_medicines_with_the_yellow_G_stripe_on_pharmacy_shelves%2C_S%C3%A3o_Paulo.jpg',
  ),
  phoneshop: commons(
    'Iphone%2C_macbook_and_smartphone_on_a_table_(Unsplash).jpg',
    'thumb/5/51/Iphone%2C_macbook_and_smartphone_on_a_table_(Unsplash).jpg/960px-Iphone%2C_macbook_and_smartphone_on_a_table_(Unsplash).jpg',
  ),
  pickle: commons(
    'Mango_Pickle_Home_Made_Style.JPG',
    'thumb/6/65/Mango_Pickle_Home_Made_Style.JPG/960px-Mango_Pickle_Home_Made_Style.JPG',
  ),
  plumber: commons(
    'Plumber_uses_two_wrenches_to_tighten_a_fitting.jpg',
    'thumb/a/a2/Plumber_uses_two_wrenches_to_tighten_a_fitting.jpg/960px-Plumber_uses_two_wrenches_to_tighten_a_fitting.jpg',
  ),
  pongal: commons('Sankranti_muggu.jpg', 'thumb/d/d9/Sankranti_muggu.jpg/960px-Sankranti_muggu.jpg'),
  punugulu: commons('Indian_snacks_24.jpg', 'thumb/a/a1/Indian_snacks_24.jpg/960px-Indian_snacks_24.jpg'),
  puppy: commons(
    'Pic_of_three_puppies.jpg',
    'thumb/f/f6/Pic_of_three_puppies.jpg/960px-Pic_of_three_puppies.jpg',
  ),
  railway: commons(
    'Diguvametta_railway_station.jpg',
    'thumb/8/88/Diguvametta_railway_station.jpg/960px-Diguvametta_railway_station.jpg',
  ),
  restaurant: commons(
    'Empty_restaurant_interior_HC08164.jpg',
    'thumb/c/c9/Empty_restaurant_interior_HC08164.jpg/960px-Empty_restaurant_interior_HC08164.jpg',
  ),
  rice: commons('BD_Mohanganj_7.jpg', 'thumb/a/a8/BD_Mohanganj_7.jpg/960px-BD_Mohanganj_7.jpg'),
  road: commons(
    'Road_construction_India.jpg',
    'thumb/8/89/Road_construction_India.jpg/960px-Road_construction_India.jpg',
  ),
  room: commons('Blue_bedroom.jpg', 'thumb/0/0c/Blue_bedroom.jpg/960px-Blue_bedroom.jpg'),
  saree: commons('Saree_image.jpg', 'thumb/9/94/Saree_image.jpg/960px-Saree_image.jpg'),
  saree2: commons('Weaving_sarees.jpg', 'thumb/8/8d/Weaving_sarees.jpg/960px-Weaving_sarees.jpg'),
  scooter: commons(
    'Honda_Activa_Rental-_Goa_3.jpg',
    'thumb/8/82/Honda_Activa_Rental-_Goa_3.jpg/960px-Honda_Activa_Rental-_Goa_3.jpg',
  ),
  spices: commons(
    'Do_I_look_colorful_%3F_(Unsplash).jpg',
    'thumb/d/d7/Do_I_look_colorful_%3F_(Unsplash).jpg/960px-Do_I_look_colorful_%3F_(Unsplash).jpg',
  ),
  stove: commons('3_burner_gas_stove.jpg', 'thumb/c/c1/3_burner_gas_stove.jpg/960px-3_burner_gas_stove.jpg'),
  sunset: commons('Andhra_nature.jpg', 'thumb/7/7c/Andhra_nature.jpg/960px-Andhra_nature.jpg'),
  sweets: commons(
    'South_Asian_sweets_and_others.jpg',
    'thumb/6/66/South_Asian_sweets_and_others.jpg/960px-South_Asian_sweets_and_others.jpg',
  ),
  table: commons(
    '500px_photo_Elegant_dining_table.jpg',
    'thumb/d/d9/500px_photo_Elegant_dining_table.jpg/960px-500px_photo_Elegant_dining_table.jpg',
  ),
  tailor: commons(
    'Sewing_machine%2C_knitting_machine_-_House_of_Guilds_in_Sighisoara%2C_Romania.jpg',
    'thumb/1/1d/Sewing_machine%2C_knitting_machine_-_House_of_Guilds_in_Sighisoara%2C_Romania.jpg/960px-Sewing_machine%2C_knitting_machine_-_House_of_Guilds_in_Sighisoara%2C_Romania.jpg',
  ),
  tandoori: commons('Tandoori.JPG', 'thumb/7/7f/Tandoori.JPG/960px-Tandoori.JPG'),
  tea: commons('A_cup_of_chai.JPG', 'thumb/c/cb/A_cup_of_chai.JPG/960px-A_cup_of_chai.JPG'),
  temple: commons(
    'Gopuram_of_a_temple.jpg',
    'thumb/6/69/Gopuram_of_a_temple.jpg/960px-Gopuram_of_a_temple.jpg',
  ),
  tree: commons('UrbanTreePlanting.JPG', 'thumb/e/ed/UrbanTreePlanting.JPG/960px-UrbanTreePlanting.JPG'),
  vada: commons('Ulundu_vada.jpg', 'thumb/1/13/Ulundu_vada.jpg/960px-Ulundu_vada.jpg'),
  vegetables: commons(
    'Raitubazar_krishnalanka.jpg',
    'thumb/d/d4/Raitubazar_krishnalanka.jpg/960px-Raitubazar_krishnalanka.jpg',
  ),
  washing: commons(
    'Toshiba_washing_machine_2024-12-22.jpg',
    'thumb/4/45/Toshiba_washing_machine_2024-12-22.jpg/960px-Toshiba_washing_machine_2024-12-22.jpg',
  ),
};
