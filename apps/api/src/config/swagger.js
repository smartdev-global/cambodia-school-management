import swaggerJsdoc from 'swagger-jsdoc';

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const slugParam = { name: 'slug', in: 'path', required: true, schema: { type: 'string' } };
const bearer = [{ bearerAuth: [] }];

const jsonBody = (properties, required = []) => ({
  required: true,
  content: {
    'application/json': {
      schema: { type: 'object', properties, ...(required.length ? { required } : {}) },
    },
  },
});

const multipartBody = {
  required: true,
  content: {
    'multipart/form-data': {
      schema: {
        type: 'object',
        properties: {
          file: { type: 'string', format: 'binary' },
          folder: { type: 'string' },
          originalName: { type: 'string' },
        },
      },
    },
  },
};

function crudCollection(tag, resourceLabel, bodySchema = null) {
  return {
    get: {
      tags: [tag],
      security: bearer,
      summary: `List ${resourceLabel}`,
      responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } },
    },
    post: {
      tags: [tag],
      security: bearer,
      summary: `Create ${resourceLabel}`,
      ...(bodySchema ? { requestBody: bodySchema } : {}),
      responses: { 201: { description: 'Created' }, 400: { description: 'Validation error' } },
    },
  };
}

function crudItem(tag, resourceLabel, includeGet = false) {
  const ops = {
    put: {
      tags: [tag],
      security: bearer,
      summary: `Update ${resourceLabel} by ID`,
      parameters: [idParam],
      responses: { 200: { description: 'Updated' }, 404: { description: 'Not found' } },
    },
    delete: {
      tags: [tag],
      security: bearer,
      summary: `Delete ${resourceLabel} by ID`,
      parameters: [idParam],
      responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } },
    },
  };
  if (includeGet) {
    ops.get = {
      tags: [tag],
      security: bearer,
      summary: `Get ${resourceLabel} by ID`,
      parameters: [idParam],
      responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } },
    };
  }
  return ops;
}

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'Cambodian Private School Management & Dynamic CMS API',
      version: '1.0.0',
      description:
        'Versioned REST API powering the dynamic bilingual (Khmer/English) public school website, Admin CMS, Dynamic Form Builder, and private School Management.',
    },
    servers: [{ url: '/api/v1', description: 'API v1' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      // System
      '/health': {
        get: { tags: ['System'], summary: 'API health check', responses: { 200: { description: 'Healthy' } } },
      },

      // Auth
      '/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Authenticate admin/staff user and receive JWT tokens',
          requestBody: jsonBody(
            { email: { type: 'string', format: 'email' }, password: { type: 'string' } },
            ['email', 'password']
          ),
          responses: { 200: { description: 'Authenticated' }, 401: { description: 'Invalid credentials' } },
        },
      },
      '/auth/refresh': {
        post: {
          tags: ['Auth'],
          summary: 'Refresh access token using refresh token',
          requestBody: jsonBody({ refreshToken: { type: 'string' } }, ['refreshToken']),
          responses: { 200: { description: 'Token refreshed' }, 401: { description: 'Invalid refresh token' } },
        },
      },
      '/auth/me': {
        get: {
          tags: ['Auth'],
          security: bearer,
          summary: 'Get current authenticated user & permissions',
          responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } },
        },
      },
      '/auth/profile': {
        put: {
          tags: ['Auth'],
          security: bearer,
          summary: 'Update current user profile (name, email, avatar)',
          requestBody: jsonBody(
            { fullName: { type: 'string' }, email: { type: 'string', format: 'email' }, avatarUrl: { type: 'string' } },
            ['fullName', 'email']
          ),
          responses: { 200: { description: 'Profile updated' } },
        },
      },
      '/auth/avatar': {
        post: {
          tags: ['Auth'],
          security: bearer,
          summary: 'Upload profile avatar image',
          requestBody: multipartBody,
          responses: { 201: { description: 'Uploaded' } },
        },
      },
      '/auth/password': {
        put: {
          tags: ['Auth'],
          security: bearer,
          summary: 'Change current user password',
          requestBody: jsonBody(
            { currentPassword: { type: 'string' }, newPassword: { type: 'string' } },
            ['currentPassword', 'newPassword']
          ),
          responses: { 200: { description: 'Password updated' }, 400: { description: 'Incorrect current password' } },
        },
      },

      // Public Website
      '/public/settings': {
        get: { tags: ['Public Website'], summary: 'Get published school website settings & footer info', responses: { 200: { description: 'OK' } } },
      },
      '/public/menus': {
        get: {
          tags: ['Public Website'],
          summary: 'Get published hierarchical header & footer menus',
          parameters: [{ name: 'location', in: 'query', schema: { type: 'string', enum: ['header', 'footer'] } }],
          responses: { 200: { description: 'OK' } },
        },
      },
      '/public/homepage': {
        get: { tags: ['Public Website'], summary: 'Get published homepage builder sections, banners, news & events', responses: { 200: { description: 'OK' } } },
      },
      '/public/pages/{slug}': {
        get: { tags: ['Public Website'], summary: 'Get a published CMS page by slug', parameters: [slugParam], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      },
      '/public/categories': {
        get: { tags: ['Public Website'], summary: 'List active content categories', responses: { 200: { description: 'OK' } } },
      },
      '/public/contents': {
        get: { tags: ['Public Website'], summary: 'List published & approved news/articles with pagination & filtering', responses: { 200: { description: 'OK' } } },
      },
      '/public/contents/{slug}': {
        get: { tags: ['Public Website'], summary: 'Get a published article by slug', parameters: [slugParam], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      },
      '/public/events': {
        get: { tags: ['Public Website'], summary: 'List published school events', responses: { 200: { description: 'OK' } } },
      },
      '/public/events/{slug}': {
        get: { tags: ['Public Website'], summary: 'Get a published school event by slug', parameters: [slugParam], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      },
      '/public/galleries': {
        get: { tags: ['Public Website'], summary: 'List published photo & video galleries with items', responses: { 200: { description: 'OK' } } },
      },
      '/public/documents': {
        get: { tags: ['Public Website'], summary: 'List public downloadable school documents', responses: { 200: { description: 'OK' } } },
      },
      '/public/teachers': {
        get: { tags: ['Public Website'], summary: 'List public-approved teacher/staff profiles (no private HR data)', responses: { 200: { description: 'OK' } } },
      },
      '/public/seo': {
        get: { tags: ['Public Website'], summary: 'Get SEO metadata rules', responses: { 200: { description: 'OK' } } },
      },
      '/public/forms': {
        get: { tags: ['Public Website'], summary: 'List active dynamic forms', responses: { 200: { description: 'OK' } } },
      },
      '/public/forms/{slug}': {
        get: { tags: ['Public Website'], summary: 'Get active dynamic form schema by slug', parameters: [slugParam], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      },
      '/public/cambodia-addresses': {
        get: {
          tags: ['Public Website'],
          summary: 'Get Cambodia administrative divisions (Province, District, Commune, Village) from MEF dataset',
          parameters: [
            { name: 'level', in: 'query', schema: { type: 'string', enum: ['provinces', 'districts', 'communes', 'villages'] } },
            { name: 'provinceCode', in: 'query', schema: { type: 'string' } },
            { name: 'districtCode', in: 'query', schema: { type: 'string' } },
            { name: 'communeCode', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'OK' } },
        },
      },
      '/public/cambodia-addresses/reverse-geocode': {
        get: {
          tags: ['Public Website'],
          summary: 'Convert GPS coordinates (lat, lng) into full Cambodian English & Khmer address',
          parameters: [
            { name: 'lat', in: 'query', required: true, schema: { type: 'number' } },
            { name: 'lng', in: 'query', required: true, schema: { type: 'number' } },
          ],
          responses: { 200: { description: 'OK' }, 400: { description: 'Invalid coordinates' } },
        },
      },
      '/public/inquiries': {
        post: {
          tags: ['Public Website'],
          summary: 'Submit contact, admission, or dynamic form inquiry',
          requestBody: jsonBody({ formSlug: { type: 'string' }, type: { type: 'string' }, values: { type: 'object' } }),
          responses: { 201: { description: 'Created' }, 400: { description: 'Validation error' } },
        },
      },
      '/public/pages': {
        get: {
          tags: ['Public Website'],
          summary: 'List published CMS pages (paginated)',
          parameters: [
            { name: 'page', in: 'query', schema: { type: 'integer' } },
            { name: 'limit', in: 'query', schema: { type: 'integer' } },
          ],
          responses: { 200: { description: 'OK' } },
        },
      },
      '/public/search': {
        get: {
          tags: ['Public Website'],
          summary: 'Search published pages, contents, events, and documents',
          parameters: [{ name: 'q', in: 'query', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'OK' } },
        },
      },
      '/public/enrollments': {
        post: {
          tags: ['Public Website'],
          summary: 'Submit 4-step online student enrollment application and receive APP code',
          requestBody: jsonBody({ studentNameEn: { type: 'string' }, dateOfBirth: { type: 'string' }, gradeApplying: { type: 'string' }, guardianName: { type: 'string' }, phone: { type: 'string' } }),
          responses: { 201: { description: 'Created' }, 400: { description: 'Validation error' } },
        },
      },
      '/public/enrollments/status': {
        get: {
          tags: ['Public Website'],
          summary: 'Track student enrollment status by application code and guardian phone',
          parameters: [
            { name: 'code', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'phone', in: 'query', required: true, schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } },
        },
      },
      '/public/careers': {
        get: {
          tags: ['Public Website'],
          summary: 'List published tech teacher & staff job openings',
          parameters: [
            { name: 'department', in: 'query', schema: { type: 'string' } },
            { name: 'employmentType', in: 'query', schema: { type: 'string' } },
            { name: 'q', in: 'query', schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'OK' } },
        },
      },
      '/public/careers/{slug}': {
        get: {
          tags: ['Public Website'],
          summary: 'Get published job opening detail by slug',
          parameters: [slugParam],
          responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } },
        },
      },
      '/public/careers/upload-cv': {
        post: {
          tags: ['Public Website'],
          summary: 'Upload candidate CV/Resume (PDF, JPG, PNG up to 5MB)',
          requestBody: multipartBody,
          responses: { 201: { description: 'Uploaded' }, 400: { description: 'Invalid file' } },
        },
      },
      '/public/careers/{slug}/apply': {
        post: {
          tags: ['Public Website'],
          summary: 'Submit candidate application for a job opening',
          parameters: [slugParam],
          requestBody: jsonBody(
            {
              fullName: { type: 'string' },
              email: { type: 'string', format: 'email' },
              phone: { type: 'string' },
              specialization: { type: 'string' },
              yearsOfExperience: { type: 'number' },
              skills: { type: 'array', items: { type: 'string' } },
              portfolioUrl: { type: 'string' },
              resumeUrl: { type: 'string' },
              coverLetter: { type: 'string' },
            },
            ['fullName', 'email', 'phone']
          ),
          responses: { 201: { description: 'Application submitted' }, 400: { description: 'Validation error' } },
        },
      },
      '/public/careers/applications/status': {
        get: {
          tags: ['Public Website'],
          summary: 'Track candidate application status by code and email/phone',
          parameters: [
            { name: 'code', in: 'query', required: true, schema: { type: 'string' } },
            { name: 'contact', in: 'query', required: true, schema: { type: 'string' } },
          ],
          responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } },
        },
      },

      // Admin Overview & Settings
      '/admin/website/overview': {
        get: { tags: ['Admin - Overview & Settings'], security: bearer, summary: 'Get dashboard KPIs, upcoming events & recent audit logs', responses: { 200: { description: 'OK' } } },
      },
      '/admin/website/settings': {
        get: { tags: ['Admin - Overview & Settings'], security: bearer, summary: 'Get school website settings', responses: { 200: { description: 'OK' } } },
        put: { tags: ['Admin - Overview & Settings'], security: bearer, summary: 'Update school website settings', responses: { 200: { description: 'Updated' } } },
      },
      '/admin/website/cambodia-addresses/sync': {
        post: {
          tags: ['Admin - Overview & Settings'],
          security: bearer,
          summary: 'Sync all Cambodia Province/District/Commune/Village records from MEF API into MongoDB',
          responses: { 200: { description: 'Synced into database' } },
        },
      },
      '/admin/website/seo': crudCollection('Admin - Overview & Settings', 'SEO rules'),
      '/admin/website/seo/{id}': crudItem('Admin - Overview & Settings', 'SEO rule'),

      // Admin Menus & Pages
      '/admin/website/menus': crudCollection('Admin - Menus & Pages', 'navigation menus'),
      '/admin/website/menus/reorder': {
        put: { tags: ['Admin - Menus & Pages'], security: bearer, summary: 'Reorder navigation menus', responses: { 200: { description: 'Reordered' } } },
      },
      '/admin/website/menus/{id}': crudItem('Admin - Menus & Pages', 'navigation menu'),
      '/admin/website/pages': crudCollection('Admin - Menus & Pages', 'CMS pages'),
      '/admin/website/pages/{id}': crudItem('Admin - Menus & Pages', 'CMS page', true),
      '/admin/website/pages/{id}/revisions': {
        get: { tags: ['Admin - Menus & Pages'], security: bearer, summary: 'List CMS page revision history', parameters: [idParam], responses: { 200: { description: 'OK' } } },
      },
      '/admin/website/pages/{id}/revisions/{revisionId}/restore': {
        post: {
          tags: ['Admin - Menus & Pages'],
          security: bearer,
          summary: 'Restore a CMS page revision',
          parameters: [idParam, { name: 'revisionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Restored' } },
        },
      },

      // Admin Homepage & Banners
      '/admin/website/sections': crudCollection('Admin - Homepage & Banners', 'homepage sections'),
      '/admin/website/sections/reorder': {
        put: { tags: ['Admin - Homepage & Banners'], security: bearer, summary: 'Reorder homepage sections', responses: { 200: { description: 'Reordered' } } },
      },
      '/admin/website/sections/{id}': crudItem('Admin - Homepage & Banners', 'homepage section'),
      '/admin/website/banners': crudCollection('Admin - Homepage & Banners', 'banners'),
      '/admin/website/banners/reorder': {
        put: { tags: ['Admin - Homepage & Banners'], security: bearer, summary: 'Reorder banners', responses: { 200: { description: 'Reordered' } } },
      },
      '/admin/website/banners/{id}': crudItem('Admin - Homepage & Banners', 'banner'),

      // Admin Content & Events
      '/admin/website/categories': crudCollection('Admin - Content & Events', 'categories'),
      '/admin/website/categories/{id}': crudItem('Admin - Content & Events', 'category'),
      '/admin/website/contents': crudCollection('Admin - Content & Events', 'articles/news'),
      '/admin/website/contents/{id}': crudItem('Admin - Content & Events', 'article/news', true),
      '/admin/website/contents/{id}/submit': {
        patch: { tags: ['Admin - Content & Events'], security: bearer, summary: 'Submit article for editorial review', parameters: [idParam], responses: { 200: { description: 'Submitted' } } },
      },
      '/admin/website/contents/{id}/approve': {
        patch: { tags: ['Admin - Content & Events'], security: bearer, summary: 'Approve article in review', parameters: [idParam], responses: { 200: { description: 'Approved' } } },
      },
      '/admin/website/contents/{id}/publish': {
        patch: { tags: ['Admin - Content & Events'], security: bearer, summary: 'Publish approved article', parameters: [idParam], responses: { 200: { description: 'Published' } } },
      },
      '/admin/website/contents/{id}/revisions': {
        get: { tags: ['Admin - Content & Events'], security: bearer, summary: 'List article revision history', parameters: [idParam], responses: { 200: { description: 'OK' } } },
      },
      '/admin/website/contents/{id}/revisions/{revisionId}/restore': {
        post: {
          tags: ['Admin - Content & Events'],
          security: bearer,
          summary: 'Restore an article revision',
          parameters: [idParam, { name: 'revisionId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Restored' } },
        },
      },
      '/admin/website/events': crudCollection('Admin - Content & Events', 'events'),
      '/admin/website/events/{id}': crudItem('Admin - Content & Events', 'event'),

      // Admin Media, Galleries & Documents
      '/admin/website/galleries': crudCollection('Admin - Media & Galleries', 'galleries'),
      '/admin/website/galleries/{id}': crudItem('Admin - Media & Galleries', 'gallery'),
      '/admin/website/galleries/{id}/items': {
        get: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'List items in a gallery', parameters: [idParam], responses: { 200: { description: 'OK' } } },
        post: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'Add item to a gallery', parameters: [idParam], responses: { 201: { description: 'Created' } } },
      },
      '/admin/website/galleries/{id}/items/{itemId}': {
        put: {
          tags: ['Admin - Media & Galleries'],
          security: bearer,
          summary: 'Update an item in a gallery',
          parameters: [idParam, { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Updated' } },
        },
        delete: {
          tags: ['Admin - Media & Galleries'],
          security: bearer,
          summary: 'Remove item from a gallery',
          parameters: [idParam, { name: 'itemId', in: 'path', required: true, schema: { type: 'string' } }],
          responses: { 200: { description: 'Deleted' } },
        },
      },
      '/admin/website/media': {
        get: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'List uploaded media & PDF files', responses: { 200: { description: 'OK' } } },
      },
      '/admin/website/media/upload': {
        post: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'Upload image or PDF file', requestBody: multipartBody, responses: { 201: { description: 'Uploaded' } } },
      },
      '/admin/website/media/{id}': {
        put: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'Rename or replace a media file', parameters: [idParam], requestBody: multipartBody, responses: { 200: { description: 'Updated' } } },
        delete: { tags: ['Admin - Media & Galleries'], security: bearer, summary: 'Delete a media file', parameters: [idParam], responses: { 200: { description: 'Deleted' } } },
      },
      '/admin/website/documents': crudCollection('Admin - Media & Galleries', 'documents'),
      '/admin/website/documents/{id}': crudItem('Admin - Media & Galleries', 'document'),

      // Admin Forms & Inquiries
      '/admin/website/forms': crudCollection('Admin - Forms & Inquiries', 'dynamic forms'),
      '/admin/website/forms/{id}': crudItem('Admin - Forms & Inquiries', 'dynamic form', true),
      '/admin/website/forms/{id}/reset-template': {
        post: { tags: ['Admin - Forms & Inquiries'], security: bearer, summary: 'Reset built-in form to default template', parameters: [idParam], responses: { 200: { description: 'Reset' } } },
      },
      '/admin/website/inquiries': {
        get: { tags: ['Admin - Forms & Inquiries'], security: bearer, summary: 'List submitted inquiries & dynamic form responses', responses: { 200: { description: 'OK' } } },
      },
      '/admin/website/inquiries/{id}': crudItem('Admin - Forms & Inquiries', 'inquiry'),
      '/admin/website/inquiries/{id}/convert-student': {
        post: { tags: ['Admin - Forms & Inquiries'], security: bearer, summary: 'Convert admission inquiry into private Student record', parameters: [idParam], responses: { 201: { description: 'Converted' } } },
      },

      // Admin School Management
      '/admin/school/teachers': crudCollection('Admin - School Management', 'teachers & staff'),
      '/admin/school/teachers/{id}': crudItem('Admin - School Management', 'teacher/staff'),
      '/admin/school/teachers/{id}/public-approval': {
        patch: { tags: ['Admin - School Management'], security: bearer, summary: 'Toggle teacher public website visibility', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/students': crudCollection('Admin - School Management', 'private students'),
      '/admin/school/students/bulk-assign': {
        post: {
          tags: ['Admin - School Management'],
          security: bearer,
          summary: 'Bulk assign academic year, grade, shift, classroom, and subjects to students',
          requestBody: jsonBody(
            {
              studentIds: { type: 'array', items: { type: 'string' } },
              academicYearId: { type: 'string' },
              gradeId: { type: 'string' },
              shiftId: { type: 'string' },
              classroomId: { type: 'string' },
              subjectIds: { type: 'array', items: { type: 'string' } },
              subjectMode: { type: 'string', enum: ['replace', 'add'] },
              forceCapacity: { type: 'boolean' },
              note: { type: 'string' },
            },
            ['studentIds']
          ),
          responses: { 200: { description: 'Assigned' }, 400: { description: 'Validation error' }, 409: { description: 'Capacity exceeded' } },
        },
      },
      '/admin/school/students/{id}/assignment': {
        put: {
          tags: ['Admin - School Management'],
          security: bearer,
          summary: 'Assign academic year, grade, shift, classroom, and subjects to a single student',
          parameters: [idParam],
          responses: { 200: { description: 'Assigned' }, 404: { description: 'Not found' }, 409: { description: 'Capacity exceeded' } },
        },
      },
      '/admin/school/students/{id}': crudItem('Admin - School Management', 'private student'),

      // Admin School Academics
      '/admin/school/academics/overview': {
        get: { tags: ['Admin - School Academics'], security: bearer, summary: 'Get academic setup overview metrics', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/academics/options': {
        get: { tags: ['Admin - School Academics'], security: bearer, summary: 'Get active academic dropdown options (years, shifts, grades, subjects, classrooms with counts, teachers)', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/academic-years': crudCollection('Admin - School Academics', 'academic years'),
      '/admin/school/academic-years/{id}': crudItem('Admin - School Academics', 'academic year'),
      '/admin/school/academic-years/{id}/set-current': {
        patch: { tags: ['Admin - School Academics'], security: bearer, summary: 'Set academic year as current', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/shifts': crudCollection('Admin - School Academics', 'study shifts'),
      '/admin/school/shifts/{id}': crudItem('Admin - School Academics', 'study shift'),
      '/admin/school/grades': crudCollection('Admin - School Academics', 'grade levels'),
      '/admin/school/grades/{id}': crudItem('Admin - School Academics', 'grade level'),
      '/admin/school/subjects': crudCollection('Admin - School Academics', 'subjects & courses'),
      '/admin/school/subjects/{id}': crudItem('Admin - School Academics', 'subject/course'),
      '/admin/school/classrooms': crudCollection('Admin - School Academics', 'classrooms'),
      '/admin/school/classrooms/{id}': crudItem('Admin - School Academics', 'classroom'),
      '/admin/school/classrooms/{id}/students': {
        get: { tags: ['Admin - School Academics'], security: bearer, summary: 'List students assigned to a classroom', parameters: [idParam], responses: { 200: { description: 'OK' } } },
      },

      // Admin School Operations
      '/admin/school/branches': crudCollection('Admin - School Operations', 'school branches'),
      '/admin/school/branches/{id}': crudItem('Admin - School Operations', 'school branch'),
      '/admin/school/branches/{id}/set-main': {
        patch: { tags: ['Admin - School Operations'], security: bearer, summary: 'Set branch as main campus', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/attendance/sheet': {
        get: { tags: ['Admin - School Operations'], security: bearer, summary: 'Get daily attendance roll-call sheet', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/attendance/bulk': {
        post: { tags: ['Admin - School Operations'], security: bearer, summary: 'Save bulk daily attendance records', responses: { 200: { description: 'Saved' } } },
      },
      '/admin/school/attendance/report': {
        get: { tags: ['Admin - School Operations'], security: bearer, summary: 'Get monthly attendance summary report', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/certificates': crudCollection('Admin - School Operations', 'student certificates'),
      '/admin/school/certificates/{id}': crudItem('Admin - School Operations', 'student certificate', true),
      '/admin/school/certificates/{id}/status': {
        patch: { tags: ['Admin - School Operations'], security: bearer, summary: 'Issue or revoke a certificate', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/promotions': crudCollection('Admin - School Operations', 'promotions & discounts'),
      '/admin/school/promotions/{id}': crudItem('Admin - School Operations', 'promotion/discount'),
      '/admin/school/promotions/{id}/toggle': {
        patch: { tags: ['Admin - School Operations'], security: bearer, summary: 'Toggle promotion active status', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/promotions/calculate': {
        post: { tags: ['Admin - School Operations'], security: bearer, summary: 'Calculate discounted tuition for a promotion code', responses: { 200: { description: 'Calculated' }, 400: { description: 'Invalid or expired' } } },
      },

      // Admin School ERP
      '/admin/school/work-confirmations': crudCollection('Admin - School ERP', 'teacher work confirmations'),
      '/admin/school/work-confirmations/{id}': crudItem('Admin - School ERP', 'teacher work confirmation'),
      '/admin/school/work-confirmations/{id}/status': {
        patch: { tags: ['Admin - School ERP'], security: bearer, summary: 'Update work confirmation status (draft/issued/revoked)', parameters: [idParam], responses: { 200: { description: 'Updated' } } },
      },
      '/admin/school/finance/summary': {
        get: { tags: ['Admin - School ERP'], security: bearer, summary: 'Get monthly income & expense summary with 6-month trend', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/finance': crudCollection('Admin - School ERP', 'finance transactions'),
      '/admin/school/finance/{id}': crudItem('Admin - School ERP', 'finance transaction'),
      '/admin/school/timetable': crudCollection('Admin - School ERP', 'class timetable slots'),
      '/admin/school/timetable/{id}': crudItem('Admin - School ERP', 'class timetable slot'),

      // Admin Careers & Tech Teacher Recruitment
      '/admin/school/careers/overview': {
        get: { tags: ['Admin - Careers & Recruitment'], security: bearer, summary: 'Get careers & hiring pipeline metrics', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/careers/jobs': crudCollection('Admin - Careers & Recruitment', 'career job postings'),
      '/admin/school/careers/jobs/{id}': crudItem('Admin - Careers & Recruitment', 'career job posting', true),
      '/admin/school/careers/applications': {
        get: { tags: ['Admin - Careers & Recruitment'], security: bearer, summary: 'List candidate applications', responses: { 200: { description: 'OK' } } },
      },
      '/admin/school/careers/applications/{id}': crudItem('Admin - Careers & Recruitment', 'candidate application', true),
      '/admin/school/careers/applications/{id}/convert-teacher': {
        post: {
          tags: ['Admin - Careers & Recruitment'],
          security: bearer,
          summary: 'Convert hired candidate into a Teacher & Staff record',
          parameters: [idParam],
          responses: { 201: { description: 'Converted' }, 400: { description: 'Already converted' } },
        },
      },

      // Admin RBAC & Audit
      '/admin/rbac/permissions': {
        get: { tags: ['Admin - RBAC & Audit'], security: bearer, summary: 'List all available RBAC permissions', responses: { 200: { description: 'OK' } } },
      },
      '/admin/rbac/roles': crudCollection('Admin - RBAC & Audit', 'roles'),
      '/admin/rbac/roles/{id}': crudItem('Admin - RBAC & Audit', 'role'),
      '/admin/rbac/users': crudCollection('Admin - RBAC & Audit', 'admin/staff users'),
      '/admin/rbac/users/{id}': crudItem('Admin - RBAC & Audit', 'admin/staff user'),
      '/admin/audit-logs': {
        get: { tags: ['Admin - RBAC & Audit'], security: bearer, summary: 'List system audit logs', responses: { 200: { description: 'OK' } } },
      },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
