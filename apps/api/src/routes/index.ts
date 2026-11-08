import type { FastifyInstance } from 'fastify'

import { contentContext } from '../lib/content-access.js'
import { guardContentRequest, normalizeError, validateRequest } from '../lib/request-validation.js'

import { imageAuditRoutes } from './image-audits.js'
import { apiKeyRoutes } from './users/apiKeys.js'
import { externalReadRoutes } from './external/read.js'
import { pdfRoutes } from './pdf.js'
import { parityRoutes } from './parity.js'
import { provisioningRoutes, completeInitialPassword } from './users/provisioning.js'
import { dashboardStats } from './dashboard.js'
import { deletionPreview } from './users/userDeletion.js'
import { fetchInvites, resendInvite, cancelInvite } from './users/invitesRoutes.js'
import {
  fetchProjectsBySubject,
  fetchProject,
  createProject,
  updateProject,
  deleteProject,
  fetchProjectActivity,
} from './projects/projectsRoute.js'
import {
  createSubject,
  fetchSubject,
  fetchAllSubjects,
  updateSubject,
  deleteSubject,
} from './subjects/subjectsRoute.js'
import {
  fetchSectionsByProject,
  fetchSection,
  createSection,
  updateSection,
  reorderSections,
  deleteSection,
} from './sections/sectionsRoute.js'
import {
  fetchUser,
  updateUser,
  deleteUser,
  fetchAllUsers,
  fetchMentionUsers,
  uploadAvatar,
  inviteUser,
} from './users/usersRoutes.js'
import {
  fetchPagesBySection,
  fetchPage,
  createPage,
  replacePage,
  updatePage,
  deletePage,
  searchPages,
} from './pages/pagesRoute.js'
import { fetchRevisions, fetchRevision, restoreRevision } from './revisions/revisionsRoute.js'
import {
  fetchPageComments,
  fetchProjectComments,
  fetchSectionComments,
  createComment,
  updateComment,
  deleteComment,
} from './comments/commentsRoute.js'
import { fetchTags, createTag, deleteTag } from './tags/tagsRoute.js'
import { fetchFavorites, toggleFavorite } from './favorites/favoritesRoute.js'
import { fetchPageViews, fetchRecentViews } from './views/viewsRoute.js'
import { fetchActivities, fetchUserActivities } from './activities/activitiesRoute.js'
import {
  uploadImage,
  deleteImage,
  serveUploadedImage,
  listImages,
  updateImage,
  editImage,
  imageUsage,
} from './images/imagesRoute.js'
import { fetchSettings, updateSetting } from './settings/settingsRoute.js'
import {
  login,
  logout,
  refresh,
  register,
  resendVerification,
  forgotPassword,
  resetPassword,
  verifyEmail,
  acceptInvite,
  me,
} from './auth/authRoutes.js'

export function registerRoutes(app: FastifyInstance) {
  app.addHook('onRequest', (request, _reply, done) => contentContext.run({ request }, done))
  app.addHook('preValidation', validateRequest)
  app.addHook('onSend', normalizeError)
  app.register(serveUploadedImage)
  app.register(externalReadRoutes, { prefix: '/api/v2/external' })
  // Auth routes (unprotected, under /api/v2)
  app.register(
    (instance, _, done) => {
      instance.register(completeInitialPassword)
      instance.register(login)
      instance.register(logout)
      instance.register(refresh)
      instance.register(register)
      instance.register(resendVerification)
      instance.register(forgotPassword)
      instance.register(resetPassword)
      instance.register(verifyEmail)
      instance.register(acceptInvite)
      instance.register(me)

      // Public: the frontend needs these before a session exists
      instance.register(fetchSettings)

      done()
    },
    { prefix: '/api/v2' },
  )

  // Protected routes
  app.register(
    (instance, _, done) => {
      instance.addHook('preHandler', instance.authenticate)
      instance.addHook('preHandler', guardContentRequest)

      instance.register(imageAuditRoutes)
      instance.register(apiKeyRoutes)
      instance.register(pdfRoutes)
      instance.register(parityRoutes)
      instance.register(provisioningRoutes)
      instance.register(dashboardStats)
      instance.register(fetchAllSubjects)
      instance.register(fetchSubject)
      instance.register(fetchProjectsBySubject)
      instance.register(fetchProject)
      instance.register(fetchSectionsByProject)
      instance.register(fetchSection)
      instance.register(fetchPagesBySection)
      instance.register(fetchPage)
      instance.register(fetchRevisions)
      instance.register(fetchRevision)
      instance.register(fetchPageComments)
      instance.register(fetchProjectComments)
      instance.register(fetchSectionComments)
      instance.register(fetchTags)
      instance.register(fetchPageViews)

      instance.register(createProject)
      instance.register(updateProject)
      instance.register(deleteProject)
      instance.register(fetchProjectActivity)

      instance.register(createSubject)
      instance.register(updateSubject)
      instance.register(deleteSubject)

      instance.register(createSection)
      instance.register(updateSection)
      instance.register(reorderSections)
      instance.register(deleteSection)

      instance.register(createPage)
      instance.register(replacePage)
      instance.register(updatePage)
      instance.register(deletePage)
      instance.register(searchPages)

      instance.register(restoreRevision)

      instance.register(createComment)
      instance.register(updateComment)
      instance.register(deleteComment)

      instance.register(deletionPreview)
      instance.register(fetchInvites)
      instance.register(resendInvite)
      instance.register(cancelInvite)
      instance.register(fetchAllUsers)
      instance.register(fetchMentionUsers)
      instance.register(fetchUser)
      instance.register(updateUser)
      instance.register(deleteUser)
      instance.register(uploadAvatar)
      instance.register(inviteUser)

      instance.register(createTag)
      instance.register(deleteTag)

      instance.register(fetchRecentViews)
      instance.register(fetchFavorites)
      instance.register(toggleFavorite)

      instance.register(fetchActivities)
      instance.register(fetchUserActivities)

      instance.register(uploadImage)
      instance.register(deleteImage)
      instance.register(listImages)
      instance.register(updateImage)
      instance.register(editImage)
      instance.register(imageUsage)

      instance.register(updateSetting)

      done()
    },
    { prefix: '/api/v2' },
  )
}
