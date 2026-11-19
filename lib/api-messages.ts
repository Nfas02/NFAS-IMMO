import type { Locale } from './types'

export const API_MESSAGES = {
  ar: {
    forbidden: 'طلب غير مصرح به.',
    unauthorized: 'غير مصرح بالوصول.',
    loadFailed: 'تعذر تحميل البيانات حالياً.',
    saveFailed: 'تعذر حفظ البيانات حالياً.',
    deleteFailed: 'تعذر تنفيذ الحذف حالياً.',
    notFound: 'العنصر المطلوب غير موجود.',
    invalidPayload: 'البيانات المدخلة غير صالحة.',
    adminLoginRateLimit: (s: number) =>
      `تم تسجيل محاولات دخول متكررة. يرجى الانتظار ${s} ثانية.`,
    adminMissingCreds: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.',
    adminAuthInitError: 'تعذر تهيئة اتصال المصادقة.',
    adminBadCreds: 'بيانات الدخول غير صحيحة.',
    adminNoPrivileges:
      'هذا الحساب لا يملك صلاحيات إدارية نشطة (admin أو super_admin).',
    adminUnconfigured:
      'المصادقة غير مهيأة بعد: يرجى ضبط Supabase أو متغيرات ADMIN_EMAIL و ADMIN_PASSWORD في ملف البيئة.',
    adminMissingSecret:
      'إعدادات جلسة الإدارة غير مكتملة في الإنتاج: يرجى ضبط ADMIN_SESSION_SECRET في متغيرات البيئة.',
    adminLoginFailed: 'تعذر إتمام تسجيل الدخول.',
    adminRoleName: 'مسؤول المنصة',
    propertyCreated: 'تمت إضافة العقار بنجاح.',
    propertyUpdated: 'تم تحديث بيانات العقار بنجاح.',
    propertyDeleted: 'تم حذف العقار بنجاح.',
    propertyNotFound: 'العقار غير موجود.',
    propertyPublicNotFound: 'العقار المطلوب غير موجود أو غير منشور.',
    propertyCreateFailed: 'تعذر إنشاء العقار.',
    propertyUpdateFailed: 'تعذر تحديث العقار.',
    propertyDeleteFailed: 'تعذر حذف العقار.',
    propertyLoadFailed: 'تعذر تحميل عقارات الإدارة.',
    locationAdded: 'تمت إضافة الموقع الجغرافي بنجاح.',
    locationUpdated: 'تم تحديث الموقع الجغرافي بنجاح.',
    locationDeleted: 'تم حذف الموقع الجغرافي بنجاح.',
    locationIdRequired: 'معرف الموقع مطلوب.',
    locationNotFound: 'الموقع غير موجود.',
    locationAddFailed: 'تعذر إضافة الموقع الجغرافي.',
    locationUpdateFailed: 'تعذر تحديث الموقع الجغرافي.',
    locationDeleteFailed: 'تعذر حذف الموقع الجغرافي.',
    locationLoadFailed: 'تعذر تحميل قائمة المواقع الجغرافية.',
    taxonomyKindInvalid: 'نوع التصنيف (kind) غير صالح.',
    taxonomyIdsRequired: 'معرف التصنيف ونوعه مطلوبان للتحديث.',
    taxonomyDeleteIdsRequired: 'معرف التصنيف ونوعه مطلوبان للحذف.',
    taxonomyNotFound: 'التصنيف غير موجود.',
    taxonomyAdded: 'تمت إضافة التصنيف بنجاح.',
    taxonomyUpdated: 'تم تحديث التصنيف بنجاح.',
    taxonomyDeleted: 'تم حذف التصنيف بنجاح.',
    taxonomyLoadFailed: 'تعذر تحميل تصنيفات العقارات.',
    taxonomyAddFailed: 'تعذر إضافة التصنيف.',
    taxonomyUpdateFailed: 'تعذر تحديث التصنيف.',
    taxonomyDeleteFailed: 'تعذر حذف التصنيف.',
    inquiryLoadFailed: 'تعذر تحميل قائمة الاستفسارات.',
    inquiryInvalidUpdate: 'بيانات تحديث الاستفسار غير صالحة.',
    inquiryNotFound: 'الاستفسار غير موجود.',
    inquiryUpdated: 'تم تحديث حالة الاستفسار.',
    inquiryUpdateFailed: 'تعذر تحديث حالة الاستفسار.',
    inquiryIdRequired: 'معرف الطلب مطلوب للحذف.',
    inquiryDeleted: 'تم حذف الطلب بنجاح.',
    inquiryDeleteFailed: 'تعذر حذف الطلب.',
    inquiryRateLimit: (s: number) =>
      `تم إرسال عدد كبير من الطلبات. يرجى المحاولة بعد ${s} ثانية.`,
    inquirySuccessOwner:
      'تم استلام طلب عرض عقارك بنجاح! سيقوم فريق NFAS IMMO بمراجعة المواصفات والتواصل معك قريباً لإتمام النشر.',
    inquirySuccessGeneral:
      'تم استلام طلبك بنجاح، سيتواصل معك فريق NFAS IMMO قريباً.',
    inquirySaveFailed: 'حدث خطأ أثناء حفظ طلبك. يرجى المحاولة لاحقاً.',
    settingsInvalidEmail: 'صيغة البريد الإلكتروني غير صحيحة.',
    settingsSaved: 'تم حفظ إعدادات المنصة بنجاح.',
    settingsSaveFailed: 'تعذر حفظ إعدادات المنصة.',
    settingsLoadFailed: 'تعذر تحميل إعدادات الوكالة.',
    favLoadFailed: 'تعذر تحميل قائمة المفضلة حالياً.',
    favRateLimit: 'تم تجاوز الحد المسموح. يرجى الانتظار قليلاً.',
    favInvalidId: 'معرف العقار غير صالح.',
    favUpdateFailed: 'تعذر تحديث قائمة المفضلة.',
    uploadAuthRequired:
      'يرجى تسجيل الدخول بحساب مالك أو وكيل أو مسؤول لرفع الصور.',
    uploadRateLimit: 'تم تجاوز حد رفع الصور مؤقتاً. يرجى الانتظار قليلاً.',
    uploadMissingFile: 'لم يتم إرفاق أي ملف صورة.',
    uploadInvalidMime: 'نوع الصورة غير مدعوم. يُسمح فقط بـ JPG و PNG و WEBP.',
    uploadTooLarge: 'حجم الصورة يجب أن لا يتجاوز 5 ميغابايت.',
    uploadInvalidBytes: 'محتوى الملف لا يطابق صيغة صورة صالحة.',
    uploadCloudMissingKey:
      'تخزين الصور السحابي غير مكتمل الإعداد (يرجى ضبط SUPABASE_SERVICE_ROLE_KEY في الخادم).',
    uploadCloudFailed: (msg: string) => `تعذر رفع الصورة إلى التخزين السحابي: ${msg}`,
    uploadProdDisabled:
      'رفع الصور إلى التخزين المحلي معطل في بيئة الإنتاج. يرجى ربط Supabase Storage.',
    uploadFailed: 'حدث خطأ أثناء رفع الصورة.',
    ownerUploadRetired:
      'تم إيقاف الرفع المباشر للصور دون تسجيل دخول لأسباب أمنية. يرجى تسجيل الدخول كمالك/وكيل عقاري لرفع الصور عبر /api/upload، أو إرسال تفاصيل عقارك الآن ومشاركة الصور لاحقاً عبر واتساب مع فريق NFAS IMMO.',
    authLoginRateLimit: (s: number) =>
      `تم تسجيل محاولات دخول متكررة. يرجى الانتظار ${s} ثانية.`,
    authRegisterRateLimit: (s: number) =>
      `تم تسجيل محاولات متكررة لإنشاء حساب. يرجى الانتظار ${s} ثانية.`,
    authForgotRateLimit: (s: number) =>
      `تم تسجيل محاولات متكررة لاستعادة كلمة المرور. يرجى الانتظار ${s} ثانية.`,
    authResetRateLimit: (s: number) =>
      `تم تسجيل محاولات متكررة. يرجى الانتظار ${s} ثانية.`,
    authNotConfigured:
      'هذه الخدمة تتطلب ربط Supabase Auth في إعدادات البيئة أولاً (الوضع الحالي: local-demo).',
    authInvalidEmailOrPassword: 'يرجى إدخال البريد الإلكتروني وكلمة المرور بشكل صحيح.',
    authUnavailable: 'تعذر تهيئة خدمة المصادقة حالياً.',
    authEmailNotConfirmed:
      'يرجى تأكيد بريدك الإلكتروني عبر رابط التفعيل المرسل إليك قبل تسجيل الدخول.',
    authWrongCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    authProfileCheckFailed: 'تعذر التحقق من ملف الحساب. يرجى المحاولة لاحقاً.',
    authBanned: 'تم حظر هذا الحساب من الوصول إلى المنصة.',
    authSuspended: 'تم تعليق هذا الحساب مؤقتاً. يرجى التواصل مع إدارة NFAS IMMO.',
    authPending: 'حسابك قيد المراجعة ولم يتم تفعيله بعد.',
    authLoginSuccess: 'تم تسجيل الدخول بنجاح.',
    authLogoutSuccess: 'تم تسجيل الخروج بنجاح.',
    authLoginError: 'تعذر إتمام تسجيل الدخول حالياً.',
    authRoleNotAllowed:
      'نوع الحساب المختار غير مسموح به عبر التسجيل العام. الأدوار المتاحة هي: عميل، مالك عقار، أو وكيل عقاري.',
    authFullNameRequired: 'يرجى إدخال الاسم الكامل (حرفان على الأقل).',
    authEmailInvalid: 'يرجى إدخال بريد إلكتروني صحيح.',
    authPhoneInvalid: 'رقم الهاتف المدخل غير صالح.',
    authEmailExists:
      'هذا البريد الإلكتروني مسجل مسبقاً. يمكنك تسجيل الدخول أو استعادة كلمة المرور.',
    authRegisterFailed: 'تعذر إنشاء الحساب. يرجى مراجعة البيانات والمحاولة مجدداً.',
    authRegisterConfirmEmail:
      'تم إنشاء حسابك بنجاح. يرجى تفقد بريدك الإلكتروني لتفعيل الحساب قبل تسجيل الدخول.',
    authRegisterSuccess: 'تم إنشاء حسابك وتسجيل الدخول بنجاح.',
    authRegisterError: 'حدث خطأ أثناء إنشاء الحساب. يرجى المحاولة لاحقاً.',
    authForgotSent:
      'إذا كان هذا البريد الإلكتروني مرتبطاً بحساب لدينا، فقد أرسلنا رابط إعادة تعيين كلمة المرور إليه.',
    authForgotError: 'تعذر معالجة طلب استعادة كلمة المرور حالياً.',
    authResetSessionInvalid:
      'جلسة إعادة التعيين غير صالحة أو منتهية الصلاحية. يرجى طلب رابط جديد.',
    authResetFailed: 'تعذر تحديث كلمة المرور. يرجى طلب رابط جديد والمحاولة مجدداً.',
    authResetSuccess: 'تم تحديث كلمة المرور بنجاح. يمكنك الآن متابعة استخدام حسابك.',
    authResetError: 'حدث خطأ أثناء تحديث كلمة المرور.',
    catalogLoadFailed: 'تعذر تحميل بيانات المواقع والتصنيفات حالياً.',
    propertiesLoadFailed: 'تعذر تحميل قائمة العقارات حالياً.',
    mapLoadFailed: 'تعذر تحميل العقارات على الخريطة حالياً.',
    propertyDetailFailed: 'تعذر تحميل تفاصيل العقار.',
  },
  fr: {
    forbidden: 'Requête non autorisée.',
    unauthorized: 'Accès non autorisé.',
    loadFailed: 'Impossible de charger les données.',
    saveFailed: 'Impossible d’enregistrer les données.',
    deleteFailed: 'Impossible de supprimer l’élément.',
    notFound: 'Élément introuvable.',
    invalidPayload: 'Données saisies invalides.',
    adminLoginRateLimit: (s: number) =>
      `Trop de tentatives de connexion. Réessayez dans ${s} secondes.`,
    adminMissingCreds: 'Veuillez saisir l’adresse e-mail et le mot de passe.',
    adminAuthInitError: 'Impossible d’initialiser le service d’authentification.',
    adminBadCreds: 'Identifiants de connexion incorrects.',
    adminNoPrivileges:
      'Ce compte ne dispose pas de droits administrateur actifs (admin ou super_admin).',
    adminUnconfigured:
      'L’authentification n’est pas configurée : veuillez configurer Supabase ou ADMIN_EMAIL / ADMIN_PASSWORD.',
    adminMissingSecret:
      'Configuration incomplète en production : ADMIN_SESSION_SECRET est requis.',
    adminLoginFailed: 'Impossible de finaliser la connexion.',
    adminRoleName: 'Administrateur',
    propertyCreated: 'Bien ajouté avec succès.',
    propertyUpdated: 'Bien mis à jour avec succès.',
    propertyDeleted: 'Bien supprimé avec succès.',
    propertyNotFound: 'Bien introuvable.',
    propertyPublicNotFound: 'Ce bien est introuvable ou n’est plus publié.',
    propertyCreateFailed: 'Impossible de créer le bien.',
    propertyUpdateFailed: 'Impossible de mettre à jour le bien.',
    propertyDeleteFailed: 'Impossible de supprimer le bien.',
    propertyLoadFailed: 'Impossible de charger les biens.',
    locationAdded: 'Lieu géographique ajouté avec succès.',
    locationUpdated: 'Lieu géographique mis à jour avec succès.',
    locationDeleted: 'Lieu géographique supprimé avec succès.',
    locationIdRequired: 'L’identifiant du lieu est requis.',
    locationNotFound: 'Lieu introuvable.',
    locationAddFailed: 'Impossible d’ajouter le lieu.',
    locationUpdateFailed: 'Impossible de mettre à jour le lieu.',
    locationDeleteFailed: 'Impossible de supprimer le lieu.',
    locationLoadFailed: 'Impossible de charger la liste des lieux.',
    taxonomyKindInvalid: 'Type de catégorie (kind) invalide.',
    taxonomyIdsRequired: 'L’identifiant et le type de catégorie sont requis.',
    taxonomyDeleteIdsRequired: 'L’identifiant et le type de catégorie sont requis.',
    taxonomyNotFound: 'Catégorie introuvable.',
    taxonomyAdded: 'Catégorie ajoutée avec succès.',
    taxonomyUpdated: 'Catégorie mise à jour avec succès.',
    taxonomyDeleted: 'Catégorie supprimée avec succès.',
    taxonomyLoadFailed: 'Impossible de charger les catégories.',
    taxonomyAddFailed: 'Impossible d’ajouter la catégorie.',
    taxonomyUpdateFailed: 'Impossible de mettre à jour la catégorie.',
    taxonomyDeleteFailed: 'Impossible de supprimer la catégorie.',
    inquiryLoadFailed: 'Impossible de charger les demandes.',
    inquiryInvalidUpdate: 'Données de mise à jour invalides.',
    inquiryNotFound: 'Demande introuvable.',
    inquiryUpdated: 'Statut de la demande mis à jour.',
    inquiryUpdateFailed: 'Impossible de mettre à jour la demande.',
    inquiryIdRequired: 'Identifiant de la demande requis.',
    inquiryDeleted: 'Demande supprimée avec succès.',
    inquiryDeleteFailed: 'Impossible de supprimer la demande.',
    inquiryRateLimit: (s: number) =>
      `Trop de demandes envoyées. Veuillez réessayer dans ${s} secondes.`,
    inquirySuccessOwner:
      'Votre annonce propriétaire a bien été reçue ! L’équipe NFAS IMMO vous contactera rapidement pour finaliser la publication.',
    inquirySuccessGeneral:
      'Votre demande a bien été envoyée. Un conseiller NFAS IMMO vous contactera rapidement.',
    inquirySaveFailed: 'Erreur lors de l’envoi de votre demande. Veuillez réessayer.',
    settingsInvalidEmail: 'Format d’adresse e-mail invalide.',
    settingsSaved: 'Paramètres de la plateforme enregistrés.',
    settingsSaveFailed: 'Impossible d’enregistrer les paramètres.',
    settingsLoadFailed: 'Impossible de charger les paramètres.',
    favLoadFailed: 'Impossible de charger vos favoris.',
    favRateLimit: 'Trop de requêtes. Veuillez patienter un instant.',
    favInvalidId: 'Identifiant de bien invalide.',
    favUpdateFailed: 'Impossible de mettre à jour vos favoris.',
    uploadAuthRequired:
      'Veuillez vous connecter en tant que propriétaire, agent ou administrateur pour importer des photos.',
    uploadRateLimit: 'Limite d’importation atteinte. Veuillez patienter.',
    uploadMissingFile: 'Aucun fichier image joint.',
    uploadInvalidMime: 'Format non pris en charge. Seuls JPG, PNG et WEBP sont autorisés.',
    uploadTooLarge: 'La taille de l’image ne doit pas dépasser 5 Mo.',
    uploadInvalidBytes: 'Le contenu du fichier ne correspond pas à une image valide.',
    uploadCloudMissingKey:
      'Stockage cloud non configuré (SUPABASE_SERVICE_ROLE_KEY manquant sur le serveur).',
    uploadCloudFailed: (msg: string) => `Échec de l’importation vers le cloud : ${msg}`,
    uploadProdDisabled:
      'Le stockage local est désactivé en production. Veuillez configurer Supabase Storage.',
    uploadFailed: 'Erreur lors de l’importation de l’image.',
    ownerUploadRetired:
      'L’envoi direct de photos sans connexion est désactivé pour des raisons de sécurité. Connectez-vous pour importer via /api/upload ou envoyez vos informations et partagez vos photos sur WhatsApp avec NFAS IMMO.',
    authLoginRateLimit: (s: number) =>
      `Trop de tentatives de connexion. Patientez ${s} secondes.`,
    authRegisterRateLimit: (s: number) =>
      `Trop de tentatives d’inscription. Patientez ${s} secondes.`,
    authForgotRateLimit: (s: number) =>
      `Trop de demandes de réinitialisation. Patientez ${s} secondes.`,
    authResetRateLimit: (s: number) =>
      `Trop de tentatives. Patientez ${s} secondes.`,
    authNotConfigured:
      'Ce service nécessite Supabase Auth dans cette configuration (mode actuel : local-demo).',
    authInvalidEmailOrPassword: 'Veuillez saisir un e-mail et un mot de passe valides.',
    authUnavailable: 'Service d’authentification indisponible pour le moment.',
    authEmailNotConfirmed:
      'Veuillez confirmer votre adresse e-mail via le lien envoyé avant de vous connecter.',
    authWrongCredentials: 'Adresse e-mail ou mot de passe incorrect.',
    authProfileCheckFailed: 'Impossible de vérifier votre profil. Veuillez réessayer.',
    authBanned: 'Ce compte a été banni de la plateforme.',
    authSuspended:
      'Ce compte est temporairement suspendu. Veuillez contacter NFAS IMMO.',
    authPending: 'Votre compte est en cours de vérification.',
    authLoginSuccess: 'Connexion réussie.',
    authLogoutSuccess: 'Déconnexion réussie.',
    authLoginError: 'Impossible de vous connecter pour le moment.',
    authRoleNotAllowed:
      'Ce rôle n’est pas autorisé à l’inscription publique. Rôles autorisés : client, propriétaire ou agent.',
    authFullNameRequired: 'Veuillez saisir votre nom complet (au moins 2 caractères).',
    authEmailInvalid: 'Veuillez saisir une adresse e-mail valide.',
    authPhoneInvalid: 'Numéro de téléphone invalide.',
    authEmailExists:
      'Cette adresse e-mail est déjà enregistrée. Vous pouvez vous connecter ou réinitialiser votre mot de passe.',
    authRegisterFailed:
      'Impossible de créer le compte. Vérifiez vos informations et réessayez.',
    authRegisterConfirmEmail:
      'Compte créé avec succès. Vérifiez votre boîte e-mail pour activer votre compte.',
    authRegisterSuccess: 'Compte créé et connecté avec succès.',
    authRegisterError: 'Erreur lors de la création du compte.',
    authForgotSent:
      'Si cette adresse e-mail est associée à un compte, un lien de réinitialisation vient d’être envoyé.',
    authForgotError: 'Impossible de traiter la demande de réinitialisation.',
    authResetSessionInvalid:
      'Session de réinitialisation expirée ou invalide. Demandez un nouveau lien.',
    authResetFailed:
      'Impossible de mettre à jour le mot de passe. Demandez un nouveau lien.',
    authResetSuccess: 'Mot de passe mis à jour avec succès.',
    authResetError: 'Erreur lors de la mise à jour du mot de passe.',
    catalogLoadFailed: 'Impossible de charger le catalogue géographique et les catégories.',
    propertiesLoadFailed: 'Impossible de charger la liste des biens.',
    mapLoadFailed: 'Impossible de charger les biens sur la carte.',
    propertyDetailFailed: 'Impossible de charger les détails du bien.',
  },
  en: {
    forbidden: 'Forbidden request.',
    unauthorized: 'Unauthorized.',
    loadFailed: 'Unable to load data right now.',
    saveFailed: 'Unable to save data right now.',
    deleteFailed: 'Unable to delete item right now.',
    notFound: 'Requested item was not found.',
    invalidPayload: 'Submitted data is invalid.',
    adminLoginRateLimit: (s: number) =>
      `Too many sign-in attempts. Please wait ${s} seconds.`,
    adminMissingCreds: 'Please enter both email and password.',
    adminAuthInitError: 'Unable to initialize authentication service.',
    adminBadCreds: 'Invalid login credentials.',
    adminNoPrivileges:
      'This account does not have active admin privileges (admin or super_admin).',
    adminUnconfigured:
      'Authentication is not configured yet: set Supabase or ADMIN_EMAIL and ADMIN_PASSWORD.',
    adminMissingSecret:
      'Incomplete production admin session configuration: ADMIN_SESSION_SECRET is required.',
    adminLoginFailed: 'Unable to complete sign-in.',
    adminRoleName: 'Administrator',
    propertyCreated: 'Property created successfully.',
    propertyUpdated: 'Property updated successfully.',
    propertyDeleted: 'Property deleted successfully.',
    propertyNotFound: 'Property not found.',
    propertyPublicNotFound: 'The requested property was not found or is no longer published.',
    propertyCreateFailed: 'Unable to create property.',
    propertyUpdateFailed: 'Unable to update property.',
    propertyDeleteFailed: 'Unable to delete property.',
    propertyLoadFailed: 'Unable to load admin properties.',
    locationAdded: 'Location added successfully.',
    locationUpdated: 'Location updated successfully.',
    locationDeleted: 'Location deleted successfully.',
    locationIdRequired: 'Location ID is required.',
    locationNotFound: 'Location not found.',
    locationAddFailed: 'Unable to add location.',
    locationUpdateFailed: 'Unable to update location.',
    locationDeleteFailed: 'Unable to delete location.',
    locationLoadFailed: 'Unable to load locations list.',
    taxonomyKindInvalid: 'Invalid taxonomy kind.',
    taxonomyIdsRequired: 'Category kind and ID are required for update.',
    taxonomyDeleteIdsRequired: 'Category kind and ID are required for deletion.',
    taxonomyNotFound: 'Category not found.',
    taxonomyAdded: 'Category added successfully.',
    taxonomyUpdated: 'Category updated successfully.',
    taxonomyDeleted: 'Category deleted successfully.',
    taxonomyLoadFailed: 'Unable to load property taxonomy.',
    taxonomyAddFailed: 'Unable to add category.',
    taxonomyUpdateFailed: 'Unable to update category.',
    taxonomyDeleteFailed: 'Unable to delete category.',
    inquiryLoadFailed: 'Unable to load inquiries.',
    inquiryInvalidUpdate: 'Invalid inquiry update data.',
    inquiryNotFound: 'Inquiry not found.',
    inquiryUpdated: 'Inquiry status updated.',
    inquiryUpdateFailed: 'Unable to update inquiry status.',
    inquiryIdRequired: 'Inquiry ID is required for deletion.',
    inquiryDeleted: 'Inquiry deleted successfully.',
    inquiryDeleteFailed: 'Unable to delete inquiry.',
    inquiryRateLimit: (s: number) =>
      `Too many requests submitted. Please try again in ${s} seconds.`,
    inquirySuccessOwner:
      'Your property submission has been received! The NFAS IMMO team will review it and reach out shortly.',
    inquirySuccessGeneral:
      'Your inquiry has been received. A NFAS IMMO advisor will contact you shortly.',
    inquirySaveFailed: 'An error occurred while saving your inquiry. Please try again.',
    settingsInvalidEmail: 'Invalid email format.',
    settingsSaved: 'Platform settings saved successfully.',
    settingsSaveFailed: 'Unable to save platform settings.',
    settingsLoadFailed: 'Unable to load agency settings.',
    favLoadFailed: 'Unable to load favorites right now.',
    favRateLimit: 'Rate limit exceeded. Please wait a moment.',
    favInvalidId: 'Invalid property ID.',
    favUpdateFailed: 'Unable to update favorites.',
    uploadAuthRequired:
      'Please sign in with an owner, agent, or admin account to upload images.',
    uploadRateLimit: 'Upload limit temporarily exceeded. Please wait a moment.',
    uploadMissingFile: 'No image file attached.',
    uploadInvalidMime: 'Unsupported image format. Only JPG, PNG, and WEBP are allowed.',
    uploadTooLarge: 'Image size must not exceed 5 MB.',
    uploadInvalidBytes: 'File content does not match a valid image signature.',
    uploadCloudMissingKey:
      'Cloud storage is incomplete (SUPABASE_SERVICE_ROLE_KEY is required on server).',
    uploadCloudFailed: (msg: string) => `Failed to upload image to cloud storage: ${msg}`,
    uploadProdDisabled:
      'Local storage uploads are disabled in production. Configure Supabase Storage.',
    uploadFailed: 'An error occurred while uploading the image.',
    ownerUploadRetired:
      'Unauthenticated guest image upload is retired for security. Sign in as an owner/agent to upload via /api/upload, or submit your property details and share photos via WhatsApp with NFAS IMMO.',
    authLoginRateLimit: (s: number) =>
      `Too many login attempts. Please wait ${s} seconds.`,
    authRegisterRateLimit: (s: number) =>
      `Too many registration attempts. Please wait ${s} seconds.`,
    authForgotRateLimit: (s: number) =>
      `Too many password reset requests. Please wait ${s} seconds.`,
    authResetRateLimit: (s: number) =>
      `Too many attempts. Please wait ${s} seconds.`,
    authNotConfigured:
      'This feature requires Supabase Auth to be configured (current mode: local-demo).',
    authInvalidEmailOrPassword: 'Please enter a valid email and password.',
    authUnavailable: 'Authentication service is currently unavailable.',
    authEmailNotConfirmed:
      'Please confirm your email address using the verification link before signing in.',
    authWrongCredentials: 'Invalid email or password.',
    authProfileCheckFailed: 'Unable to verify account profile. Please try again later.',
    authBanned: 'This account has been banned from accessing the platform.',
    authSuspended:
      'This account is temporarily suspended. Please contact NFAS IMMO support.',
    authPending: 'Your account is awaiting review and is not active yet.',
    authLoginSuccess: 'Signed in successfully.',
    authLogoutSuccess: 'Signed out successfully.',
    authLoginError: 'Unable to sign in right now.',
    authRoleNotAllowed:
      'Selected account type is not permitted for public registration. Available roles: client, owner, or agent.',
    authFullNameRequired: 'Please enter your full name (at least 2 characters).',
    authEmailInvalid: 'Please enter a valid email address.',
    authPhoneInvalid: 'Invalid phone number format.',
    authEmailExists:
      'This email is already registered. Please sign in or reset your password.',
    authRegisterFailed:
      'Unable to create account. Please review your details and try again.',
    authRegisterConfirmEmail:
      'Account created successfully. Please check your email to verify your account before signing in.',
    authRegisterSuccess: 'Account created and signed in successfully.',
    authRegisterError: 'An error occurred while creating your account.',
    authForgotSent:
      'If this email is associated with an account, we have sent a password reset link.',
    authForgotError: 'Unable to process password reset request right now.',
    authResetSessionInvalid:
      'Reset session is invalid or expired. Please request a new reset link.',
    authResetFailed:
      'Unable to update password. Please request a new reset link and try again.',
    authResetSuccess: 'Password updated successfully.',
    authResetError: 'An error occurred while updating password.',
    catalogLoadFailed: 'Unable to load locations and taxonomy right now.',
    propertiesLoadFailed: 'Unable to load properties list right now.',
    mapLoadFailed: 'Unable to load map properties right now.',
    propertyDetailFailed: 'Unable to load property details.',
  },
} as const

export function getApiMessages(locale: Locale = 'ar') {
  return API_MESSAGES[locale] || API_MESSAGES.ar
}
