import data from '../data/multiplied-adhkar.json';

export const multipliedItems = [
  ...data.categories.flatMap((category) => category.entries.map((entry) => ({
    ...entry,
    categoryId: 'multiplied',
    categoryTitleAr: category.ar,
    categoryTitleEn: category.en,
  }))),
  {
    ...data.additional,
    categoryId: 'multiplied',
    categoryTitleAr: data.additional.ar,
    categoryTitleEn: data.additional.en,
  },
];

export function multipliedTitle(item, lang = 'ar') {
  return lang === 'ar' ? item?.categoryTitleAr : item?.categoryTitleEn;
}
