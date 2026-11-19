export interface INavigationRoute {
  name: string
  displayName: string
  meta: { icon: string }
  children?: INavigationRoute[]
}

export default {
  root: {
    name: '/',
    displayName: 'navigationRoutes.home',
  },
  routes: [
    {
      name: 'dashboard',
      displayName: 'dashboard',
      meta: {
        icon: 'vuestic-iconset-dashboard',
      },
    },
    {
      name: 'dao-tao',
      displayName: 'Đào tạo',
      meta: {
        icon: 'meeting_room',
      },
      children: [
        {
          name: 'enrolls',
          displayName: 'enrolls',
          meta: {
            icon: 'meeting_room',
          },
        },
        {
          name: 'rooms',
          displayName: 'rooms',
          meta: {
            icon: 'meeting_room',
          },
        },
        {
          name: 'courses',
          displayName: 'courses',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'roadmaps',
          displayName: 'map',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'classes',
          displayName: 'classes',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'students',
          displayName: 'students',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'AttendanceAndGradePage',
          displayName: 'AttendanceAndGrade',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    {
      name: 'tao-chinh',
      displayName: 'Tài chính',
      meta: {
        icon: 'monetization_on',
      },
      children: [
        {
          name: 'fees',
          displayName: 'fees',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'payrolls',
          displayName: 'payrolls',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    {
      name: 'nhan-su',
      displayName: 'Nhân sự',
      meta: {
        icon: 'manage_accounts',
      },
      children: [
        {
          name: 'staffAttendance',
          displayName: 'staffAttendance',
          meta: {
            icon: 'menu_book',
          },
        },
        {
          name: 'staffs',
          displayName: 'staffs',
          meta: {
            icon: 'menu_book',
          },
        },
      ]
    },
    // {
    //   name: 'classes',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'school',
    //   },
    // },
    // {
    //   name: 'students',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'group',
    //   },
    // },
    // {
    //   name: 'fees',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'payments',
    //   },
    // },
    // {
    //   name: 'settings',
    //   displayName: 'menu.dashboard',
    //   meta: {
    //     icon: 'settings',
    //   },
    // },
  ] as INavigationRoute[],
}