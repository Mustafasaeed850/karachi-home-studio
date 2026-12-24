import { Message, Photo } from './models.js'

const DAY = 86_400_000
const CHANGES = ['set', 'add', 'remove', 'count', 'size', 'more', 'less', 'theme', 'house', 'shape', 'surprise'] // the requests that change the house
const share = (part, whole) => (whole ? part / whole : null)

/** How the models do in real use: what the messages and photos of the last days show. */
export async function use(days = 30) {
  const recent = { $match: { createdAt: { $gte: new Date(Date.now() - days * DAY) } } }
  const middle = { $percentile: { input: '$ms', p: [0.5], method: 'approximate' } }
  const surest = { $map: { input: { $objectToArray: '$found' }, as: 'one', in: { $cond: [{ $gte: [{ $first: '$$one.v.sure' }, 0.5] }, 1, 0] } } } // of a photo
  const count = (condition) => ({ $sum: { $cond: [condition, 1, 0] } })
  const is = (outcome) => ({ $eq: ['$outcome', outcome] })
  const changed = { $gt: [{ $size: { $setIntersection: [{ $ifNull: ['$meant.do', '$requests.do'] }, CHANGES] } }, 0] }
  const [[chat], [photo], perDay] = await Promise.all([
    Message.aggregate([recent, { $group: {
      _id: null, count: { $sum: 1 }, done: count({ $and: [is('done'), changed] }), undone: count(is('undone')), asked: count(is('asked')), corrected: count({ $gt: [{ $size: { $ifNull: ['$meant', []] } }, 0] }), sure: { $avg: '$sure' }, ms: middle
    } }]),
    Photo.aggregate([recent, { $group: {
      _id: null, count: { $sum: 1 }, houses: count({ $gte: ['$house', 0.5] }), shown: { $sum: { $size: { $objectToArray: '$found' } } }, corrected: { $sum: { $size: { $objectToArray: { $ifNull: ['$chosen', {}] } } } },
      sure: { $avg: { $cond: [{ $gte: ['$house', 0.5] }, { $avg: surest }, null] } }, ms: middle
    } }]),
    Message.aggregate([recent, { $group: { _id: { $dateToString: { date: '$createdAt', format: '%Y-%m-%d' } }, count: { $sum: 1 }, undone: count(is('undone')) } }, { $sort: { _id: 1 } }])
  ])
  return {
    days,
    chat: chat && { count: chat.count, kept: share(chat.done, chat.done + chat.undone), asked: share(chat.asked, chat.count), corrected: chat.corrected, sure: chat.sure, ms: chat.ms[0], perDay: perDay.map(({ _id, count: n, undone }) => ({ day: _id, count: n, undone })) },
    photo: photo && { count: photo.count, houses: photo.houses, kept: 1 - share(photo.corrected, photo.shown), corrected: photo.corrected, sure: photo.sure, ms: photo.ms[0] }
  }
}
