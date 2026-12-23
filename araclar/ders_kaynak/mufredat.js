// 1-58. derslerin öğrettiği harf ve işaretler (ek dersler: 58.1, 58.2 ...).
// Harfler orijinal HotKey sırasındadır. İşaretler Türkçe metindeki sıklığa göre dizilir: dört Türkçe derlemde (UD BOUN, IMST,
// Kenet, Penn; 2,86 milyon karakter) sayılan sıra . , ' " - ? : % / ! ; ( ) $ & \ * biçimindedir. Yanında sayı isteyenler
// (% ₺ $ gibi) rakamlardan sonradır. Derlemlerde hemen hiç geçmeyen @ ₺ € # _ + = günlük kullanıma göre yerleştirildi.
// Ender işaretlerin (^ ~ ` ´ ¨ æ ß é ¼ ¾ £) dersi yoktur.
const ORTAK = ["'", '"', '-', '?', ':', '/', '!', ';', '()', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '%', '₺', '@', '+=', '$', '_', '&', '*', '#', '€', '½', '<>'];
exports.q = ['jfkdlsşa', 'h', 'g', 'i', 'ç', '.', 'r', 'u', 'm', 'v', 'n', 't', 'y', 'q', 'e', 'b', 'ı', 'o', 'c', 'ö', 'ü', 'p', 'z', 'x', 'ğ', 'w', ','].concat(ORTAK);
exports.f = ['akemiluy', 't', 'ü', 'ş', '.', ',', 'ı', 'r', 's', 'c', 'z', 'o', 'd', 'n', 'ğ', 'ç', 'g', 'h', 'v', 'b', 'f', 'p', 'j', 'ö', 'q', 'w', 'x'].concat(ORTAK);
exports.ek = ['\\', '[]', '{}', '|'];
