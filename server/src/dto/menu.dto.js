/**
 * Menu Item Data Transfer Objects.
 */

/**
 * Single menu item for client display.
 * @param {import('mongoose').Document} item
 * @returns {object}
 */
const toMenuItemDTO = (item) => ({
  id: item._id.toString(),
  vendorId: item.vendorId.toString(),
  name: item.name,
  description: item.description,
  price: item.price,
  category: item.category,
  isVegetarian: item.isVegetarian,
  isAvailable: item.isAvailable,
  preparationTime: item.preparationTime,
  imageUrl: item.imageUrl,
});

/**
 * Menu item list grouped by category.
 * @param {Array<import('mongoose').Document>} items
 * @returns {{ categories: Array<{ name: string, items: Array }> }}
 */
const toMenuListDTO = (items) => {
  const categoryMap = new Map();

  for (const item of items) {
    const cat = item.category;
    if (!categoryMap.has(cat)) {
      categoryMap.set(cat, []);
    }
    categoryMap.get(cat).push(toMenuItemDTO(item));
  }

  const categories = [];
  for (const [name, categoryItems] of categoryMap) {
    categories.push({ name, items: categoryItems });
  }

  return { categories };
};

module.exports = {
  toMenuItemDTO,
  toMenuListDTO,
};
