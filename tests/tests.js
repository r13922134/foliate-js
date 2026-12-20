import './epubcfi-tests.js'
import './fb2-tests.js'
import { testUnreadableImage, testFailedInitialization } from './fb2-failure-tests.js'

await testUnreadableImage()
await testFailedInitialization()
