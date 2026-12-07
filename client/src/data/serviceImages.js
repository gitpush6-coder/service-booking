import acRepairImage from '../assets/service-images/ac-repair.webp'
import applianceRepairImage from '../assets/service-images/appliance-repair.webp'
import deepHomeCleaningImage from '../assets/service-images/deep-home-cleaning.webp'
import electricalImage from '../assets/service-images/electrical.webp'
import homeCleaningImage from '../assets/service-images/home-cleaning.webp'
import paintingImage from '../assets/service-images/painting.webp'
import pestControlImage from '../assets/service-images/pest-control.webp'
import plumbingImage from '../assets/service-images/plumbing.webp'
import salonBeautyImage from '../assets/service-images/salon-beauty.webp'

const categoryImages = {
  'home-cleaning': homeCleaningImage,
  plumbing: plumbingImage,
  electrical: electricalImage,
  'ac-repair': acRepairImage,
  'beauty-salon': salonBeautyImage,
  'salon-beauty': salonBeautyImage,
  painting: paintingImage,
  'appliance-repair': applianceRepairImage,
  'pest-control': pestControlImage,
}

const serviceImages = {
  'deep-home-cleaning': deepHomeCleaningImage,
}

export function getCategoryImage(categoryId) {
  return categoryImages[categoryId] ?? null
}

export function getServiceImage(categoryId, serviceId) {
  return serviceImages[serviceId] ?? getCategoryImage(categoryId)
}
