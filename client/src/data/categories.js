const categoryIcons = {
  'home-cleaning': 'cleaning',
  plumbing: 'plumbing',
  electrical: 'electrical',
  'ac-repair': 'cooling',
  'beauty-salon': 'beauty',
  painting: 'painting',
  'appliance-repair': 'appliance',
  'pest-control': 'pest',
}

export function getCategoryIcon(categoryId) {
  return categoryIcons[categoryId] ?? 'beauty'
}
